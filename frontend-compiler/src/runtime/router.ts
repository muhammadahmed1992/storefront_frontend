import { scanRoutes } from "./route-scanner.js";

export type Route = {
  path: string;
  component: string;
};

export class Router {
  private routes: Route[] = [];

  loadFromPages(dir: string) {
    this.routes = scanRoutes(dir);
  }

  register(route: Route) {
    this.routes.push(route);
  }

  getRoutes() {
    return this.routes;
  }

  match(path: string): Route | undefined {
    return this.routes.find(r => r.path === path);
  }
}