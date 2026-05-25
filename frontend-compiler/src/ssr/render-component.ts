import "../runtime/reactive-state.js";

import { render } from "@lit-labs/ssr";
import { html } from "lit";

export async function renderComponent(tag: string): Promise<string> {

  const template = html`
    <${tag}></${tag}>
  `;

  let output = "";

  for await (const chunk of render(template)) {
    output += chunk;
  }

  return output;
}