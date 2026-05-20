/**
 * <store-supplier-cta> — “Send quote to suppliers” style block (UI kit bottom section).
 */

class StoreSupplierCta extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        *, *::before, *::after { box-sizing: border-box; margin: 0; }
        .section {
          background: linear-gradient(135deg, #e7f1ff 0%, #f8f9fa 50%, #fff 100%);
          border: 1px solid #e9ecef;
          border-radius: 12px;
          padding: 2.5rem 1.5rem;
          text-align: center;
        }
        @media (min-width: 768px) {
          .section { padding: 3rem 2.5rem; }
        }
        h2 {
          font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Inter, sans-serif;
          font-size: clamp(1.35rem, 3vw, 1.75rem);
          font-weight: 700;
          color: #212529;
          margin-bottom: 0.75rem;
          line-height: 1.25;
        }
        p {
          font-size: 0.9375rem;
          color: #6c757d;
          max-width: 520px;
          margin: 0 auto 1.5rem;
          line-height: 1.55;
        }
        .card {
          max-width: 480px;
          margin: 0 auto;
          background: #fff;
          border-radius: 10px;
          padding: 1.25rem;
          box-shadow: 0 4px 24px rgba(0,0,0,.06);
          border: 1px solid #e9ecef;
        }
        h3 {
          font-size: 0.9375rem;
          font-weight: 700;
          color: #212529;
          margin-bottom: 1rem;
          text-align: left;
        }
        .row {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
          margin-bottom: 0.75rem;
        }
        .seg {
          flex: 1;
          min-width: 120px;
          padding: 0.5rem 0.75rem;
          border: 1px solid #dee2e6;
          border-radius: 8px;
          background: #f8f9fa;
          font-size: 0.8125rem;
          font-weight: 600;
          color: #495057;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }
        .seg:hover { border-color: #0d6efd; color: #0d6efd; }
        .seg.is-on { background: #0d6efd; color: #fff; border-color: #0d6efd; }
        input {
          width: 100%;
          padding: 0.65rem 0.85rem;
          border: 1px solid #ced4da;
          border-radius: 8px;
          font-size: 0.875rem;
          margin-bottom: 0.75rem;
        }
        input:focus {
          outline: none;
          border-color: #0d6efd;
          box-shadow: 0 0 0 3px rgba(13,110,253,.15);
        }
        button {
          width: 100%;
          padding: 0.7rem 1rem;
          background: #0d6efd;
          color: #fff;
          border: none;
          border-radius: 8px;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s, transform 0.15s;
        }
        button:hover { background: #0b5ed7; }
        button:active { transform: scale(0.98); }
      </style>
      <div class="section">
        <h2>An easy way to send requests to all suppliers</h2>
        <p>Drop a note for wholesale or clinic orders. This demo only shows the UI — no data is sent.</p>
        <div class="card">
          <h3>Send quote to suppliers</h3>
          <div class="row" id="unitSeg">
            <button type="button" class="seg is-on" data-unit="Litres">Litres</button>
            <button type="button" class="seg" data-unit="Kgs">Kgs</button>
          </div>
          <input type="text" id="inq" placeholder="Quantity or message" autocomplete="off" />
          <button type="button" id="send">Send inquiry</button>
        </div>
      </div>
    `;

    const segs = this.shadowRoot.querySelectorAll('.seg');
    segs.forEach((b) =>
      b.addEventListener('click', () => {
        segs.forEach((s) => s.classList.remove('is-on'));
        b.classList.add('is-on');
      })
    );

    this.shadowRoot.getElementById('send').addEventListener('click', () => {
      window.dispatchEvent(
        new CustomEvent('toast:show', {
          detail: { message: 'Inquiry recorded (demo only).', type: 'success' },
        })
      );
      this.shadowRoot.getElementById('inq').value = '';
    });
  }
}

customElements.define('store-supplier-cta', StoreSupplierCta);
