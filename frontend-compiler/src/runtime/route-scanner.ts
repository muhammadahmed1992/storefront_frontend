import fs from "node:fs";
import path from "node:path";
import type { Route } from "./router.js";

export function scanRoutes(pagesDir: string): Route[] {
  const routes: Route[] = [];

  if (!fs.existsSync(pagesDir)) return routes;

  const folders = fs.readdirSync(pagesDir);

  for (const folder of folders) {
    const routeFile = path.join(pagesDir, folder, "route.json");

    if (!fs.existsSync(routeFile)) continue;

    try {
      const raw = fs.readFileSync(routeFile, "utf-8");
      const json = JSON.parse(raw);

      if (json?.path) {
        routes.push({
          path: json.path,
          component: folder
        });
      }

    } catch (e) {
      console.error(`Invalid route.json in ${folder}`);
    }
  }

  return routes;
}