import { BaseElement } from "./base-element.js";

class Parent extends BaseElement {
  child = new Child();

  protected onInit(): void {
    this.listen(this, "test-event", (e: any) => {
      console.log("Parent received:", e.detail);
    });

    // simulate child emission
    setTimeout(() => {
      this.child.trigger();
    }, 10);
  }
}

class Child extends BaseElement {
  trigger() {
    this.emit("test-event", {
      message: "Hello from child",
    });
  }
}

const p = new Parent();
p.connectedCallback();