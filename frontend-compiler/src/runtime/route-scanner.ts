import fs from "node:fs";
import path from "node:path";
import type { Route } from "./router.js";

export function scanRoutes(pagesDir: string): Route[] {
  const routes: Route[] = [];

  if (!fs.existsSync(pagesDir)) {
    return routes; // SAFE FAIL, not crash
  }

  const files = fs.readdirSync(pagesDir);

  for (const file of files) {
    const fullPath = path.join(pagesDir, file);

    if (fs.statSync(fullPath).isDirectory()) {
      routes.push({
        path: `/${file}`,
        component: file
      });
    }
  }

  return routes;
}