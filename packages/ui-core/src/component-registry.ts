const PREFIX = "ah-";

const registered = new Set<string>();

export function defineComponent(
  componentClass: CustomElementConstructor & {
    componentName?: string;
  }
) {
  const name = componentClass.componentName;

  if (!name) {
    throw new Error("componentName is required");
  }

  const tag = `${PREFIX}${name}`;

  if (registered.has(tag)) return;

  customElements.define(tag, componentClass);
  registered.add(tag);
}