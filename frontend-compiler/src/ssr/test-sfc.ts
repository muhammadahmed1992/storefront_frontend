import { renderSFC } from "./render-sfc.js";

async function run() {
  const html = await renderSFC("../admin-panel/src/components/ah-dashboard");
  console.log(html);
}

run();