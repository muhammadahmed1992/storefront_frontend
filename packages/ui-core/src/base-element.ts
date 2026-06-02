import { LitElement } from "lit";

export abstract class BaseElement<
  TState = Record<string, unknown>,
> extends LitElement {
  protected state: TState = {} as TState;
  private cleanupCallbacks: (() => void)[] = [];

  constructor() {
    super();
    this.state = this.initialState();
  }

  protected setState(partial: Partial<TState>): void {
    this.state = {
      ...this.state,
      ...partial,
    };

    this.requestUpdate();
  }

  protected initialState(): TState {
    return {} as TState;
  }
  /**
   * SSR Detection
   */
  get isServer(): boolean {
    return typeof window === "undefined";
  }

  /**
   * Hydration Detection
   */
  private hydrated = false;

  get isHydrated(): boolean {
    return this.hydrated;
  }

  /**
   * Lifecycle
   */
  protected onInit(): void {}

  protected onHydrated(): void {}

  protected onDestroy(): void {}

  connectedCallback(): void {
    super.connectedCallback();

    this.onInit();
  }

  firstUpdated(): void {
    this.hydrated = true;

    this.onHydrated();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();

    for (const callback of this.cleanupCallbacks) {
      callback();
    }

    this.cleanupCallbacks = [];

    this.onDestroy();
  }

  /**
   * Cleanup Registry
   */
  protected registerCleanup(callback: () => void): void {
    this.cleanupCallbacks.push(callback);
  }

  protected emit<T = unknown>(eventName: string, detail?: T): void {
    const event = new CustomEvent<T>(eventName, {
      detail,
      bubbles: true,
      composed: true,
    });

    this.dispatchEvent(event);
  }

  protected listen<T extends Event = Event>(
    target: EventTarget,
    event: string,
    handler: (event: T) => void,
    options?: AddEventListenerOptions,
  ): void {
    const wrapped = handler as EventListener;

    target.addEventListener(event, wrapped, options);

    this.registerCleanup(() => {
      target.removeEventListener(event, wrapped, options);
    });
  }
}
