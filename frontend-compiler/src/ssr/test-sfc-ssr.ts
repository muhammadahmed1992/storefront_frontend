import "./render-component.js";

import { renderComponent } from "./render-component.js";

async function run() {

  const html = await renderComponent("ah-dashboard");

  console.log(html);
}

run();