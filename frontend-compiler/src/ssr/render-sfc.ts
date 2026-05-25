import { compileComponent } from "../core/component-compiler.js";
import { render } from "@lit-labs/ssr";
import { html } from "lit";

export async function renderSFC(componentDir: string) {

  const compiled = compileComponent(componentDir);

  const template = html`
    <ah-dashboard></ah-dashboard>
  `;

  let output = "";

  for await (const chunk of render(template)) {
    output += chunk;
  }

  return output;
}