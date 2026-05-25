import { LitElement, html, css } from "lit";
import { customElement } from "lit/decorators.js";

@customElement("ah-test")
class AhTest extends LitElement {

  static styles = css`
    h1 {
      color: red;
    }
  `;

  render() {
    return html`
      <h1>SSR Component Working</h1>
      <p>LitElement SSR success</p>
    `;
  }
}

export default AhTest;