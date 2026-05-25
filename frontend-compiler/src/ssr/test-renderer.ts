import "./test-component.js";

import { html } from "lit";
import { renderPage } from "./renderer.js";

async function run() {

  const output = await renderPage(
    html`
      <ah-test></ah-test>
    `
  );

  console.log(output);
}

run();