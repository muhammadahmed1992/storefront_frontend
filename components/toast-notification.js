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
          z-index: var(--z-toast);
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
          background: var(--color-neutral-0);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-lg), var(--shadow-sm);
          border-left: 4px solid var(--color-brand-navy);
          pointer-events: auto;
          animation: slideIn 300ms var(--ease-standard) forwards;
          position: relative;
          overflow: hidden;
        }
        .toast--success { border-left-color: var(--color-success-muted); }
        .toast--error   { border-left-color: var(--color-error-muted); }
        .toast--warning { border-left-color: var(--color-warning-muted); }
        .toast--info    { border-left-color: var(--color-brand-navy); }

        .toast.is-leaving {
          animation: slideOut 300ms var(--ease-standard) forwards;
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
          color: var(--color-text);
          margin-bottom: 2px;
        }
        .toast__msg {
          font-size: 0.8125rem;
          color: var(--color-text-secondary);
          line-height: 1.4;
          white-space: pre-wrap;
          word-break: break-word;
        }

        .toast__close {
          width: 24px; height: 24px;
          background: none;
          border: none;
          cursor: pointer;
          color: var(--color-text-muted);
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--radius-sm);
          flex-shrink: 0;
          transition: color var(--transition-fast), background var(--transition-fast);
          padding: 0;
          font-size: 1rem;
          line-height: 1;
          margin-top: -2px;
        }
        .toast__close:hover { color: var(--color-text); background: var(--color-brand-surface); }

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
    return {
      success: 'var(--color-success-muted)',
      error: 'var(--color-error-muted)',
      warning: 'var(--color-warning-muted)',
      info: 'var(--color-brand-navy)',
    }[type] || 'var(--color-brand-navy)';
  }
}

if (!customElements.get('toast-notification')) {
  customElements.define('toast-notification', ToastNotification);
}
