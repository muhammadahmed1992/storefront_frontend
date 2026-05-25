import { compileComponent } from "./component-compiler.js";
import { generateLitClass } from "./class-generator.js";
import { validateComponentName } from "./component-validator.js";

export function compile(componentName: string, path: string) {
  validateComponentName(componentName);

  const comp = compileComponent(path);

  const finalClass = generateLitClass(componentName, comp);

  return finalClass;
}