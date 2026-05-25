import fs from "node:fs";
import path from "node:path";

export interface CompiledComponent {
  template: string;
  styles: string;
  logic: string;
}

const componentPrefix = "ah-";
export function compileComponent(componentDir: string): CompiledComponent {
  const htmlPath = path.join(componentDir, `${componentPrefix}dashboard.html`);
  const cssPath = path.join(componentDir, `${componentPrefix}dashboard.scss`);
  const tsPath = path.join(componentDir, `${componentPrefix}dashboard.ts`);

  const template = fs.readFileSync(htmlPath, "utf-8");
  const styles = fs.readFileSync(cssPath, "utf-8");
  const logic = fs.readFileSync(tsPath, "utf-8");

  return {
    template,
    styles,
    logic,
  };
}