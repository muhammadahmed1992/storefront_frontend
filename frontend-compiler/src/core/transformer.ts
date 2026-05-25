import { transformBindings } from "./binding-engine.js";
import { CompiledComponent } from "./component-compiler.js";

export function transformToLit(comp: CompiledComponent) {
  const { template, styles, logic } = comp;

  const safeTemplate = transformBindings(template);

  const renderBlock = `
  render() {
    return html\`
      ${safeTemplate}
    \`;
  }
  `;

  const styleBlock = `
  static styles = css\`
    ${styles}
  \`;
  `;

  return {
    renderBlock,
    styleBlock,
    logicBlock: logic,
  };
}