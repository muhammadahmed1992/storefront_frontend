import { BaseElement } from "@ui-core/base-element";
import { html } from "lit";
import { defineComponent } from "@ui-core/component-registry";

export class AhDashboard extends BaseElement {
  static componentName = "dashboard";

  render() {
    return html`<h1>Dashboard</h1>`;
  }
}

defineComponent(AhDashboard);