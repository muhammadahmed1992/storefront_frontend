export function transformBindings(template: string) {
  return template.replace(
    /\$\{(\w+)\}/g,
    (_m, p1) => `\${this.state.${p1}}`
  );
}