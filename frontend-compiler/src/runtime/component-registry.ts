type ComponentCtor = CustomElementConstructor;

class ComponentRegistry {
  private registry = new Map<string, ComponentCtor>();

  register(name: string, component: ComponentCtor) {
    this.registry.set(name, component);
  }

  get(name: string): ComponentCtor | undefined {
    return this.registry.get(name);
  }

  has(name: string): boolean {
    return this.registry.has(name);
  }
}

export const registry = new ComponentRegistry();