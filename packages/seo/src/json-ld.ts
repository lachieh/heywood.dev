import type { Graph, Thing, WithContext } from "schema-dts";
import type { HeadScript } from "./head";

export function jsonLd<T extends Thing>(value: WithContext<T> | Graph) {
  return {
    type: "application/ld+json",
    // A "</script>" inside a value must not end the script.
    children: JSON.stringify(value).replaceAll("<", "\\u003c"),
  } satisfies HeadScript;
}
