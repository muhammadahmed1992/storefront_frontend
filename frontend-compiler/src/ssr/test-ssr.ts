import { html } from "lit";
import { render } from "@lit-labs/ssr";

const template = html`
  <h1>Hello SSR</h1>
  <p>Lit SSR is working</p>
`;

async function run() {
  let output = "";

  for await (const chunk of render(template)) {
    output += chunk;
  }

  console.log(output);
}

run();