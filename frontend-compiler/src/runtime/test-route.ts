import path from "node:path";
import { scanRoutes } from "./route-scanner.js";

const pagesDir = path.resolve(
  process.cwd(),
  "../admin-panel/src/pages"
);

const routes = scanRoutes(pagesDir);

console.log(routes);