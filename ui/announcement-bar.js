/** Default announcement — replace via CMS / bootstrap.announcement */
export const ANNOUNCEMENT_STORAGE_KEY = 'storefront_announcement_dismissed';

export const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 'default-shipping',
    message: 'Free shipping on orders over a threshold — details at checkout',
    href: null,
    icon: 'shipping',
    dismissible: true,
  },
];

/**
 * Resolve announcement items from bootstrap or defaults.
 * @param {object} [bootstrap]
 */
export function resolveAnnouncements(bootstrap) {
  const fromBootstrap = bootstrap?.announcement?.items ?? bootstrap?.announcements;
  if (Array.isArray(fromBootstrap) && fromBootstrap.length) {
    return fromBootstrap;
  }
  return DEFAULT_ANNOUNCEMENTS;
}

function announcementIcon(icon) {
  if (icon === 'shipping') {
    return `<svg class="icon icon-sm announcement-bar__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v1"/><path d="M14 9h4l3 3v5c0 .6-.4 1-1 1h-2"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>`;
  }
  if (icon === 'offer') {
    return `<svg class="icon icon-sm announcement-bar__icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 12V8H6a2 2 0 0 1-2-2 2 2 0 0 1 2-2h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-7"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>`;
  }
  return '';
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * @param {Array<{ id?: string, message: string, href?: string|null, icon?: string, dismissible?: boolean }>} items
 */
export function renderAnnouncementBar(items = DEFAULT_ANNOUNCEMENTS) {
  if (!items.length) return '';

  const item = items[0];
  const id = item.id || 'announcement-default';
  const dismissible = item.dismissible !== false;
  const messageHtml = item.href
    ? `<a href="${esc(item.href)}" class="announcement-bar__link">${esc(item.message)}</a>`
    : `<span class="announcement-bar__text">${esc(item.message)}</span>`;

  return `
<div class="announcement-bar" id="announcementBar" data-announcement-id="${esc(id)}" role="region" aria-label="Store announcement">
  <div class="announcement-bar__inner container">
    ${announcementIcon(item.icon)}
    ${messageHtml}
    ${dismissible ? `<button type="button" class="announcement-bar__dismiss" id="announcementDismiss" aria-label="Dismiss announcement"><svg class="icon icon-sm" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>` : ''}
  </div>
</div>`;
}

export function mountAnnouncementBar(root, bootstrap) {
  const slot = root || document.getElementById('spa-announcement-slot');
  if (!slot) return;

  const items = resolveAnnouncements(bootstrap);
  const item = items[0];
  if (!item) {
    slot.innerHTML = '';
    return;
  }

  const id = item.id || 'announcement-default';
  try {
    const dismissed = JSON.parse(localStorage.getItem(ANNOUNCEMENT_STORAGE_KEY) || '[]');
    if (Array.isArray(dismissed) && dismissed.includes(id)) {
      slot.innerHTML = '';
      return;
    }
  } catch {
    /* ignore */
  }

  slot.innerHTML = renderAnnouncementBar(items);

  slot.querySelector('#announcementDismiss')?.addEventListener('click', () => {
    try {
      const dismissed = JSON.parse(localStorage.getItem(ANNOUNCEMENT_STORAGE_KEY) || '[]');
      const next = Array.isArray(dismissed) ? [...new Set([...dismissed, id])] : [id];
      localStorage.setItem(ANNOUNCEMENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      localStorage.setItem(ANNOUNCEMENT_STORAGE_KEY, JSON.stringify([id]));
    }
    const bar = slot.querySelector('#announcementBar');
    bar?.classList.add('is-dismissed');
    window.setTimeout(() => { slot.innerHTML = ''; }, 220);
  });
}
