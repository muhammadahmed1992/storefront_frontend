import fs from "node:fs";
import path from "node:path";

export function loadComponent(componentPath: string) {
  const htmlPath = path.join(componentPath, "dashboard.html");
  const stylePath = path.join(componentPath, "dashboard.scss");
  const tsPath = path.join(componentPath, "dashboard.ts");

  const template = fs.readFileSync(htmlPath, "utf-8");
  const styles = fs.readFileSync(stylePath, "utf-8");
  const logic = fs.readFileSync(tsPath, "utf-8");

  return {
    template,
    styles,
    logic,
  };
}