const email = '<a href="mailto:accounts@hellotimber.com">accounts@hellotimber.com</a>';
const pages = new Map([
  [
    "/",
    {
      title: "Hellotimber, LLC",
      content: `<h1>Hellotimber, LLC</h1>
      <p class="lead">We build developer tools and applications for the web and mobile devices.</p>
      <p>Hellotimber, LLC is a software engineering studio founded by Lachlan Heywood in Marietta, Georgia, United States.</p>
      <h2>Contact</h2><p>${email}</p>`,
    },
  ],
  [
    "/support",
    {
      title: "Support",
      content: `<h1>Support</h1>
      <p class="lead">Need help with a Hellotimber app or developer tool?</p>
      <p>Email ${email} with the product name, what you were trying to do and what happened instead.</p>
      <h2>Reporting a problem</h2>
      <p>Include the app version and your device or operating system if you know them. Please remove personal information from screenshots and never send passwords or access keys.</p>`,
    },
  ],
  [
    "/privacy",
    {
      title: "Privacy Policy",
      content: `<h1>Privacy Policy</h1>
      <p>This policy covers the Hellotimber, LLC website and email support. Individual apps may have their own privacy policies.</p>
      <h2>Visiting this site</h2>
      <p>We use Cloudflare to deliver and protect this website. It processes technical information such as your IP address and the page requested. We don’t use advertising trackers or analytics cookies.</p>
      <h2>Contacting us</h2>
      <p>When you email us, we use your email address and the information you provide to respond and troubleshoot issues. Google Workspace processes these messages for us.</p>
      <h2>Questions and requests</h2>
      <p>To ask about your information or request a copy, correction or deletion, contact ${email}.</p>`,
    },
  ],
]);

const style = `
  * { box-sizing: border-box }
  body { margin: auto; padding: 0 6vw; max-width: 76rem; min-height: 100svh; display: flex; flex-direction: column; background: #f8f7f0; color: #133d32; font: 1.125rem/1.55 system-ui, sans-serif }
  header, footer, nav, .brand { display: flex; align-items: center; gap: 1.5rem; flex-wrap: wrap }
  header, footer { justify-content: space-between; padding: 1.75rem 0; font-size: 1rem }
  header { border-bottom: 1px solid #bac9bc }
  footer { border-top: 1px solid #bac9bc; font-size: .9rem }
  .brand { gap: .65rem; font-weight: 700; font-size: 1.25rem; letter-spacing: -.04em; text-decoration: none }
  a { color: inherit; text-underline-offset: .25em; text-decoration-color: #63917c; overflow-wrap: anywhere }
  a:hover { color: #965018 }
  main { margin: auto 0; padding: clamp(3rem,8vw,7rem) 0 }
  h1, .lead { font-family: Georgia, serif; font-weight: 400; letter-spacing: -.045em; text-wrap: balance }
  h1 { font-size: clamp(2.35rem,8.8vw,6.5rem); margin: 0 0 2rem; line-height: 1.05 }
  .lead { font-size: clamp(1.65rem,3.6vw,2.75rem); max-width: 35ch; line-height: 1.16; margin: 0 0 1.75rem }
  p { max-width: 56ch; margin: .5rem 0 }
  h2 { margin: 2rem 0 .4rem; font-size: 1.15rem }
`;

export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url, 301);
    }
    const page = pages.get(url.pathname.replace(/\/$/, "") || "/");
    const title = page?.title ?? "Page not found";
    const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title === "Hellotimber, LLC" ? title : title + " · Hellotimber, LLC"}</title>
<style>${style}</style></head>
<body>
<header><a class="brand" href="/"><svg width="34" height="38" viewBox="0 0 34 38" aria-hidden="true"><path fill="currentColor" d="M17 0 30 18H24L34 32H20V38H14V32H0L10 18H4Z"/></svg>Hellotimber</a>
<nav><a href="/support">Support</a><a href="/privacy">Privacy Policy</a></nav></header>
<main>${page?.content ?? '<h1>Page not found</h1><a href="/">Return home</a>'}</main>
<footer>Hellotimber, LLC · Georgia Domestic Limited Liability Company</footer>
</body></html>`;
    return new Response(request.method === "HEAD" ? null : html, {
      status: page ? 200 : 404,
      headers: { "Content-Type": "text/html; charset=utf-8", "X-Content-Type-Options": "nosniff" },
    });
  },
};
