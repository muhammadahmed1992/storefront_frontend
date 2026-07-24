import { escHtml } from './html.js';

/**
 * Render a UI Kit button or link styled as a button.
 * Preserves existing btn/btn-* class conventions.
 */
export function renderButton(label, options = {}) {
  const {
    variant = 'primary',
    type = 'button',
    className = '',
    attrs = {},
    href = null,
    disabled = false,
    id = '',
    spa = Boolean(href),
  } = options;

  const classes = escHtml(`btn btn-${variant}${className ? ` ${className}` : ''}`);
  const idAttr = id ? ` id="${escHtml(id)}"` : '';
  const disabledAttr = disabled ? ' disabled style="opacity:.5"' : '';
  const spaAttr = spa && href ? ' data-spa' : '';
  const extraAttrs = Object.entries(attrs)
    .map(([key, val]) => ` ${escHtml(key)}="${escHtml(val)}"`)
    .join('');

  if (href) {
    return `<a href="${escHtml(href)}" class="${classes}"${spaAttr}${disabledAttr}${extraAttrs}>${escHtml(label)}</a>`;
  }

  return `<button type="${escHtml(type)}" class="${classes}"${idAttr}${disabledAttr}${extraAttrs}>${escHtml(label)}</button>`;
}
