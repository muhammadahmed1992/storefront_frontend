import { TemplateResult } from "lit";
import { render } from "@lit-labs/ssr";

export async function renderPage(
  template: TemplateResult
): Promise<string> {

  let output = "";

  for await (const chunk of render(template)) {
    output += chunk;
  }

  return output;
}