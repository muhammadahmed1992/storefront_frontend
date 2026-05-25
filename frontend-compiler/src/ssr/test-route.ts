import { Router } from "../runtime/router.js";
import { renderRoute } from "./render-route.js";

const router = new Router();

router.loadFromPages("admin-panel/src/pages");

async function run() {
  const html = await renderRoute(router, "/dashboard");

  console.log("===== SSR OUTPUT =====");
  console.log(html);
}

run();