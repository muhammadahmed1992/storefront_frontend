/**
 * <toast-notification> Web Component
 * Auto-dismissing toast messages (success / error / info).
 *
 * Triggered via window event:
 *   window.dispatchEvent(new CustomEvent('toast:show', {
 *     detail: { message: 'Item added!', type: 'success', duration: 3500 }
 *   }));
 *
 * Place once in the page: <toast-notification></toast-notification>
 */

class ToastNotification extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }

        .stack {
          position: fixed;
          bottom: 1.5rem;
          right: 1rem;
          left: 1rem;
          z-index: 500;
          display: flex;
          flex-direction: column-reverse;
          gap: 0.625rem;
          pointer-events: none;
          align-items: flex-end;
        }
        @media (min-width: 640px) {
          .stack { left: auto; min-width: 320px; max-width: 400px; }
        }

        .toast {
          width: 100%;
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
          padding: 0.875rem 1rem;
          background: #fff;
          border-radius: 10px;
          box-shadow: 0 8px 24px rgba(0,0,0,.14), 0 1px 3px rgba(0,0,0,.06);
          border-left: 4px solid #1a2a4a;
          pointer-events: auto;
          animation: slideIn 300ms cubic-bezier(.4,0,.2,1) forwards;
          position: relative;
          overflow: hidden;
        }
        .toast--success { border-left-color: #2d7a4a; }
        .toast--error   { border-left-color: #c0392b; }
        .toast--warning { border-left-color: #e67e22; }
        .toast--info    { border-left-color: #1a2a4a; }

        .toast.is-leaving {
          animation: slideOut 300ms cubic-bezier(.4,0,.2,1) forwards;
        }

        @keyframes slideIn {
          from { opacity: 0; transform: translateX(100%); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideOut {
          from { opacity: 1; transform: translateX(0); }
          to   { opacity: 0; transform: translateX(110%); }
        }

        .toast__icon {
          font-size: 1.125rem;
          flex-shrink: 0;
          line-height: 1;
          margin-top: 1px;
        }

        .toast__body { flex: 1; min-width: 0; }
        .toast__title {
          font-size: 0.8125rem;
          font-weight: 700;
          color: #1a1a1a;
          margin-bottom: 2px;
        }
        .toast__msg {
          font-size: 0.8125rem;
          color: #5a5a5a;
          line-height: 1.4;
          white-space: pre-wrap;
          word-break: break-word;
        }

        .toast__close {
          width: 24px; height: 24px;
          background: none;
          border: none;
          cursor: pointer;
          color: #8a8a8a;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          flex-shrink: 0;
          transition: color 150ms, background 150ms;
          padding: 0;
          font-size: 1rem;
          line-height: 1;
          margin-top: -2px;
        }
        .toast__close:hover { color: #1a1a1a; background: #f2f0eb; }

        /* Progress bar */
        .toast__progress {
          position: absolute;
          bottom: 0; left: 0;
          height: 3px;
          background: currentColor;
          opacity: .25;
          border-radius: 0 2px 2px 0;
          transform-origin: left;
          animation: progress linear forwards;
        }
        @keyframes progress {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      </style>
      <div class="stack" id="stack" role="region" aria-live="polite" aria-label="Notifications"></div>
    `;

    window.addEventListener('toast:show', (e) => this._show(e.detail));
  }

  _show({ message = '', type = 'info', title = '', duration = 3500 }) {
    const stack = this.shadowRoot.getElementById('stack');
    if (!stack) return;

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const titles = { success: 'Success', error: 'Error', warning: 'Warning', info: 'Notice' };

    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.setAttribute('role', 'alert');
    el.innerHTML = `
      <div class="toast__icon">${icons[type] || icons.info}</div>
      <div class="toast__body">
        <div class="toast__title">${title || titles[type]}</div>
        <div class="toast__msg">${message}</div>
      </div>
      <button class="toast__close" aria-label="Dismiss">✕</button>
      <div class="toast__progress" style="animation-duration:${duration}ms; color:${this._progressColor(type)};"></div>
    `;

    stack.prepend(el);

    const dismiss = () => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 300);
    };

    el.querySelector('.toast__close').addEventListener('click', dismiss);

    const timer = setTimeout(dismiss, duration);
    el.addEventListener('mouseenter', () => clearTimeout(timer));
    el.addEventListener('mouseleave', () => setTimeout(dismiss, 1000));
  }

  _progressColor(type) {
    return { success: '#2d7a4a', error: '#c0392b', warning: '#e67e22', info: '#1a2a4a' }[type] || '#1a2a4a';
  }
}

if (!customElements.get('toast-notification')) {
  customElements.define('toast-notification', ToastNotification);
}
