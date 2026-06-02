import { BaseElement } from "./base-element.js";

type TestState = {
  count: number;
};

class TestComponent extends BaseElement<TestState> {
  protected initialState(): TestState {
    return {
      count: 0,
    };
  }

  public increment(): void {
    this.setState({
      count: this.state.count + 1,
    });

    console.log(this.state);
  }
}

const component = new TestComponent();

component.increment();
component.increment();