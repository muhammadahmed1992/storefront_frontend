import { Router } from "../runtime/router.js";
import { render } from "@lit-labs/ssr";
import { html } from "lit";

export async function renderRoute(router: Router, url: string) {
  const route = router.match(url);

  if (!route) {
    return "<h1>404 - Not Found</h1>";
  }

  // TEMP: placeholder component rendering
  const template = html`
    <h1>Route: ${route.path}</h1>
    <p>Component: ${route.component}</p>
  `;

  let output = "";

  for await (const chunk of render(template)) {
    output += chunk;
  }

  return output;
}