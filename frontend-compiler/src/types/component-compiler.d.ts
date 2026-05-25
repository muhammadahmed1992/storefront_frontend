declare module "./core/component-compiler.js" {
  export function compileComponent(componentDir: string): {
    template: string;
    styles: string;
    logic: string;
  };
}