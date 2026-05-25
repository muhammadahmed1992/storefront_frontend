import { CompiledComponent } from "./component-compiler";
import { transformToLit } from "./transformer";
import { validateComponentName } from "./component-validator";
import { createReactiveState } from "../runtime/reactive-state.js";

function toClassName(tag: string) {
  return tag
    .split("-")
    .map(p => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

export function generateLitClass(componentName: string, comp: CompiledComponent) {
  
    if (!validateComponentName(componentName)) {
        throw new Error(`Invalid component name: ${componentName}. It must contain at least one hyphen and cannot start with out ah.`);
    }

    const className = toClassName(componentName);
    const lit = transformToLit(comp);
    const state = extractState(comp.logic);

    return `
    import { LitElement, html, css } from "lit";
    import { createReactiveState } from "../runtime/reactive-state.js";
    export class ${className} extends LitElement {

    constructor() {
        super();
        this.state = createReactiveState(this, ${state});
    }

    ${lit.renderBlock}

    ${lit.styleBlock}

    }

    customElements.define("${componentName}", ${className});`;
}

function extractState(logic: string) {
  const match = logic.match(/state\s*=\s*({[\s\S]*?})/);
  return match ? match[1] : "{}";
}