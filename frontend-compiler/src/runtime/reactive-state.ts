export function createReactiveState(component: any, initialState: any) {
  return new Proxy(initialState, {
    set(target, key, value) {
      target[key as string] = value;

      // trigger re-render if component exists
      if (component && typeof component.requestUpdate === "function") {
        component.requestUpdate();
      }

      return true;
    },
  });
}