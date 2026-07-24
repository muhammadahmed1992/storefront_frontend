/**
 * Reusable thumbnail preview component.
 *
 * Usage:
 * <app-thumbnail src="/uploads/x.png"></app-thumbnail>
 * <app-thumbnail src="/uploads/x.png" is-close-button="true"></app-thumbnail>
 *
 * Events:
 * - thumbnail:close
 */
class AppThumbnail extends HTMLElement {
  static get observedAttributes() {
    return ['src', 'alt', 'is-close-button', 'size', 'fit'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._objectUrl = null;
    this.shadowRoot.innerHTML = `
      <style>
        :host { display:inline-block; }
        .wrap {
          position: relative;
          width: var(--thumb-size, 120px);
          height: var(--thumb-size, 120px);
          border: 1px solid var(--neutral-200);
          border-radius: var(--radius-md);
          background: var(--neutral-50);
          overflow: hidden;
        }
        img {
          width: 100%;
          height: 100%;
          object-fit: var(--thumb-fit, cover);
          display: block;
        }
        .close {
          position: absolute;
          top: 6px;
          right: 6px;
          width: 22px;
          height: 22px;
          border: 1px solid var(--neutral-300);
          border-radius: var(--radius-full);
          background: color-mix(in srgb, var(--color-neutral-0) 95%, transparent);
          color: var(--neutral-700);
          cursor: pointer;
          display: none;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          line-height: 1;
          padding: 0;
        }
        .close:hover { background: var(--neutral-100); }
      </style>
      <div class="wrap">
        <img />
        <button class="close" type="button" aria-label="Remove image">✕</button>
      </div>
    `;

    this._img = this.shadowRoot.querySelector('img');
    this._close = this.shadowRoot.querySelector('.close');

    this._close.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('thumbnail:close', { bubbles: true, detail: { source: this } }));
    });
  }

  connectedCallback() {
    this._render();
  }

  disconnectedCallback() {
    this._revokeObjectUrl();
  }

  attributeChangedCallback() {
    this._render();
  }

  set isCloseButton(value) {
    this.setAttribute('is-close-button', String(!!value));
  }
  get isCloseButton() {
    return this.getAttribute('is-close-button') === 'true';
  }

  /**
   * Accepts File/Blob or URL string.
   * @param {File|Blob|string|null} input
   */
  setInput(input) {
    this._revokeObjectUrl();
    if (!input) {
      this.setAttribute('src', '');
      return;
    }
    if (typeof input === 'string') {
      this.setAttribute('src', input);
      return;
    }
    if (input instanceof Blob) {
      this._objectUrl = URL.createObjectURL(input);
      this.setAttribute('src', this._objectUrl);
    }
  }

  _revokeObjectUrl() {
    if (this._objectUrl) {
      URL.revokeObjectURL(this._objectUrl);
      this._objectUrl = null;
    }
  }

  _render() {
    const src = this.getAttribute('src') || '';
    const alt = this.getAttribute('alt') || 'Thumbnail';
    const size = this.getAttribute('size') || '120';
    const fit = this.getAttribute('fit') || 'cover';

    this.style.setProperty('--thumb-size', `${Number(size) || 120}px`);
    this.style.setProperty('--thumb-fit', fit);

    this._img.src = src;
    this._img.alt = alt;
    this._img.style.display = src ? 'block' : 'none';
    this._close.style.display = this.isCloseButton ? 'flex' : 'none';
    this.style.display = src ? 'inline-block' : 'none';
  }
}

if (!customElements.get('app-thumbnail')) {
  customElements.define('app-thumbnail', AppThumbnail);
}
