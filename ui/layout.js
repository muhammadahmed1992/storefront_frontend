import { escHtml } from './html.js';

export function renderPageTitle(title, { tag = 'h2', className = 'mb-0' } = {}) {
  return `<${tag} class="${escHtml(className)}">${escHtml(title)}</${tag}>`;
}

export function renderSectionHeading(title, subtitle = '') {
  return `
<header class="mb-6">
  <h2 class="text-3xl mb-2">${escHtml(title)}</h2>
  ${subtitle ? `<p class="text-secondary mb-0">${escHtml(subtitle)}</p>` : ''}
</header>`;
}

export function renderContentSection(content, { className = 'py-10' } = {}) {
  return `
<section class="${escHtml(className)}">
  <div class="container">
    ${content}
  </div>
</section>`;
}

export function renderGrid(content, {
  id = '',
  cols = 'row-cols-2 md:row-cols-3 lg:row-cols-4',
  gap = 'gap-4',
  className = 'row',
} = {}) {
  const idAttr = id ? ` id="${escHtml(id)}"` : '';
  return `<div class="${escHtml(className)} ${escHtml(cols)} ${escHtml(gap)}"${idAttr}>${content}</div>`;
}

export function renderPanel(content, { className = 'card p-4' } = {}) {
  return `<div class="${escHtml(className)}">${content}</div>`;
}
