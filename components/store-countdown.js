/**
 * <store-countdown> — Deal countdown (days / hours / min / sec) in Shadow DOM.
 * Attribute: end — ISO date string for deadline (default: 3 days from first paint).
 */

class StoreCountdown extends HTMLElement {
  static get observedAttributes() {
    return ['end'];
  }

  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._applyEnd();
    this._render();
    this._tick();
    this._timer = setInterval(() => this._tick(), 1000);
  }

  attributeChangedCallback() {
    if (!this.shadowRoot) return;
    this._applyEnd();
    this._tick();
  }

  disconnectedCallback() {
    clearInterval(this._timer);
  }

  _applyEnd() {
    const endAttr = this.getAttribute('end');
    this._end = endAttr ? new Date(endAttr) : new Date(Date.now() + 3 * 86400000);
  }

  _tick() {
    const now = Date.now();
    let ms = this._end - now;
    if (ms < 0) ms = 0;
    const s = Math.floor(ms / 1000);
    const days = Math.floor(s / 86400);
    const hours = Math.floor((s % 86400) / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;

    const box = (label, val) =>
      `<div class="cd-box"><span class="cd-val">${String(val).padStart(2, '0')}</span><span class="cd-lab">${label}</span></div>`;

    this.shadowRoot.querySelector('.cd-grid').innerHTML =
      box('Days', days) + box('Hours', hours) + box('Min', mins) + box('Sec', secs);
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        *, *::before, *::after { box-sizing: border-box; }
        .wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.35rem;
        }
        .label {
          font-size: 0.6875rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #6c757d;
        }
        .cd-grid {
          display: flex;
          gap: 0.5rem;
        }
        .cd-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          min-width: 3rem;
          padding: 0.4rem 0.35rem;
          background: #fff;
          border: 1px solid #dee2e6;
          border-radius: 8px;
          box-shadow: 0 1px 2px rgba(0,0,0,.04);
        }
        .cd-val {
          font-size: 1.125rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          color: #0d6efd;
          line-height: 1.1;
        }
        .cd-lab {
          font-size: 0.625rem;
          color: #868e96;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          margin-top: 2px;
        }
      </style>
      <div class="wrap">
        <span class="label">Ends in</span>
        <div class="cd-grid"></div>
      </div>
    `;
  }
}

customElements.define('store-countdown', StoreCountdown);
