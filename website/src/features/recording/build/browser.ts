import { execFileSync } from "node:child_process";

interface Reply {
  readonly id?: number;
  readonly method?: string;
  readonly params?: Record<string, unknown>;
  readonly result?: Record<string, unknown>;
  readonly error?: { readonly message: string };
  readonly sessionId?: string;
}

const SESSION = `recording-${process.pid}`;
const agentBrowser = (...args: string[]) =>
  execFileSync("agent-browser", ["--session", SESSION, ...args], { encoding: "utf8" }).trim();

/** One tab of a headless Chrome that `agent-browser` starts, driven over its debugging protocol. */
export class Tab {
  private nextId = 1;
  private readonly waiting = new Map<
    number,
    { resolve: (result: Record<string, unknown>) => void; reject: (error: Error) => void }
  >();
  private readonly inFlight = new Map<string, string>();
  private lastRequest = Date.now();
  private failure: Error | undefined;

  private readonly socket: WebSocket;
  private sessionId: string | undefined;

  private constructor(socket: WebSocket) {
    this.socket = socket;
    socket.addEventListener("message", ({ data }) =>
      this.receive(JSON.parse(String(data)) as Reply),
    );
    socket.addEventListener("close", () => {
      for (const { reject } of this.waiting.values()) reject(new Error("The browser closed."));
    });
  }

  static async open(): Promise<Tab> {
    agentBrowser("open", "about:blank");
    const socket = new WebSocket(agentBrowser("get", "cdp-url"));
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", () => reject(new Error("Can't reach the browser.")), {
        once: true,
      });
    });
    const tab = new Tab(socket);
    const { targetId } = await tab.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await tab.send("Target.attachToTarget", { targetId, flatten: true });
    tab.sessionId = sessionId as string;
    await Promise.all(["Page.enable", "Runtime.enable", "Network.enable"].map((m) => tab.send(m)));
    return tab;
  }

  static close(): void {
    agentBrowser("close");
  }

  send(method: string, params: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params, sessionId: this.sessionId }));
    });
  }

  /** Runs `expression` in the page, and throws what the page threw or logged as an error. */
  async evaluate<T>(expression: string): Promise<T> {
    const { result, exceptionDetails } = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails !== undefined) throw new Error(describe(exceptionDetails));
    if (this.failure !== undefined) throw this.failure;
    return (result as { value: T }).value;
  }

  async waitFor(expression: string): Promise<void> {
    const deadline = Date.now() + 20_000;
    while (!(await this.evaluate<boolean>(expression))) {
      if (Date.now() > deadline) throw new Error(`Timed out waiting for ${expression}.`);
      await pause(100);
    }
  }

  /** Resolves once nothing has loaded for half a second. */
  async networkIdle(): Promise<void> {
    const deadline = Date.now() + 20_000;
    while (this.inFlight.size > 0 || Date.now() - this.lastRequest < 500) {
      if (Date.now() > deadline)
        throw new Error(`Still loading: ${[...this.inFlight.values()].join(", ")}`);
      await pause(50);
    }
  }

  async screenshot(): Promise<Buffer> {
    const { data } = await this.send("Page.captureScreenshot", {
      format: "png",
      optimizeForSpeed: true,
    });
    return Buffer.from(data as string, "base64");
  }

  private receive({ id, method, params, result, error }: Reply): void {
    if (id !== undefined) {
      const caller = this.waiting.get(id);
      this.waiting.delete(id);
      if (error === undefined) caller?.resolve(result ?? {});
      else caller?.reject(new Error(error.message));
    } else if (method === "Network.requestWillBeSent") {
      // The dev server's event stream stays open for good.
      if (params!.type === "EventSource") return;
      this.inFlight.set(params!.requestId as string, (params!.request as { url: string }).url);
      this.lastRequest = Date.now();
    } else if (method === "Network.loadingFinished" || method === "Network.loadingFailed") {
      this.inFlight.delete(params!.requestId as string);
      this.lastRequest = Date.now();
    } else if (method === "Runtime.exceptionThrown") {
      this.failure ??= new Error(describe(params!.exceptionDetails));
    } else if (method === "Runtime.consoleAPICalled" && params!.type === "error") {
      const args = params!.args as { value?: unknown; description?: string }[];
      this.failure ??= new Error(args.map((arg) => arg.description ?? String(arg.value)).join(" "));
    }
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function describe(details: unknown): string {
  const { text, exception } = details as { text: string; exception?: { description?: string } };
  return exception?.description ?? text;
}
