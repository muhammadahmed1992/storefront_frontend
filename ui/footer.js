/** Footer link groups — future CMS/admin can replace via renderFooter({ groups }). */
export const FOOTER_LINK_GROUPS = [
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: '#' },
      { label: 'Investors', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Blog & News', href: '#' },
    ],
  },
  {
    title: 'Shop',
    links: [
      { label: 'All products', href: '/products', spa: true },
      { label: 'Categories', href: '/categories', spa: true },
      { label: 'Brands', href: '/brands', spa: true },
      { label: 'Campaigns', href: '/campaigns', spa: true },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Contact us', href: '#' },
      { label: 'Live chat', href: '#' },
      { label: 'Shipping info', href: '#' },
      { label: 'Track order', href: '#' },
    ],
  },
  {
    title: 'Policies',
    links: [
      { label: 'Privacy policy', href: '#' },
      { label: 'Terms of service', href: '#' },
      { label: 'Refund policy', href: '#' },
      { label: 'Safe purchase', href: '#' },
    ],
  },
];

export const FOOTER_SOCIAL_LINKS = [
  { label: 'Instagram', href: '#', abbr: 'IG' },
  { label: 'Facebook', href: '#', abbr: 'FB' },
  { label: 'YouTube', href: '#', abbr: 'YT' },
];

export const FOOTER_PAYMENT_BADGES = ['Visa', 'MC', 'Amex'];

export const FOOTER_COPYRIGHT = '© 2026 StoreFront. All rights reserved.';

export const FOOTER_TAGLINE = 'Premium skincare & beauty, curated for you.';

function renderFooterNav(groups) {
  return groups.map((group) => `
    <div class="shell-footer-col">
      <h6 class="shell-footer-heading type-label">${group.title}</h6>
      <ul class="shell-footer-links">
        ${group.links.map((link) => {
    const spa = link.spa ? ' data-spa' : '';
    return `<li><a href="${link.href}"${spa}>${link.label}</a></li>`;
  }).join('')}
      </ul>
    </div>`).join('');
}

function renderSocialLinks(links) {
  return links.map((item) =>
    `<a href="${item.href}" class="shell-footer-social-link" aria-label="${item.label}"><span aria-hidden="true">${item.abbr}</span></a>`,
  ).join('');
}

function renderPaymentBadges(badges) {
  return badges.map((label) => `<span class="shell-footer-payment-badge">${label}</span>`).join('');
}

/**
 * Render premium storefront footer HTML.
 * @param {{
 *   groups?: typeof FOOTER_LINK_GROUPS,
 *   social?: typeof FOOTER_SOCIAL_LINKS,
 *   payments?: string[],
 *   copyright?: string,
 *   tagline?: string,
 *   showNewsletter?: boolean,
 * }} [data]
 */
export function renderFooter(data = {}) {
  const groups = data.groups || FOOTER_LINK_GROUPS;
  const social = data.social || FOOTER_SOCIAL_LINKS;
  const payments = data.payments || FOOTER_PAYMENT_BADGES;
  const copyright = data.copyright || FOOTER_COPYRIGHT;
  const tagline = data.tagline || FOOTER_TAGLINE;
  const showNewsletter = data.showNewsletter !== false;

  return `
<footer class="shell-footer" id="spa-footer">
  <div class="shell-footer-main container">
    <div class="shell-footer-brand">
      <div class="shell-logo shell-logo--footer">
        <span class="shell-logo-mark" aria-hidden="true"></span>
        <span class="shell-logo-text">Store<span class="text-primary">Front</span></span>
      </div>
      <p class="shell-footer-tagline type-caption">${tagline}</p>
      <div class="shell-footer-social" aria-label="Social links">
        ${renderSocialLinks(social)}
      </div>
    </div>
    <nav class="shell-footer-nav" aria-label="Footer">
      ${renderFooterNav(groups)}
    </nav>
    ${showNewsletter ? `
    <div class="shell-footer-newsletter">
      <h6 class="shell-footer-heading type-label">Newsletter</h6>
      <p class="type-caption">Get updates on new arrivals and exclusive offers.</p>
      <form class="shell-footer-newsletter-form" aria-label="Newsletter signup">
        <input type="email" class="form-control" placeholder="Your email" autocomplete="email" disabled aria-disabled="true">
        <button type="button" class="btn btn-primary" disabled aria-disabled="true">Subscribe</button>
      </form>
      <p class="shell-footer-cms-note type-caption">Newsletter — CMS integration coming soon</p>
    </div>` : ''}
  </div>
  <div class="shell-footer-bottom">
    <div class="container shell-footer-bottom-inner">
      <p class="shell-footer-copyright type-caption">${copyright}</p>
      <div class="shell-footer-meta">
        <button type="button" class="shell-footer-region-btn" disabled aria-disabled="true">Region &amp; currency — CMS</button>
        <div class="shell-footer-payments" aria-label="Accepted payment methods">
          ${renderPaymentBadges(payments)}
        </div>
      </div>
    </div>
  </div>
</footer>`;
}

/** Mount footer — replaces #spa-footer or fills #spa-footer-slot. Skips if SSR already rendered shell footer. */
export function mountFooter(root = document.getElementById('spa-footer')) {
  if (!root) return;
  if (root.classList?.contains('shell-footer')) return;
  const html = renderFooter();
  if (root.tagName === 'FOOTER') {
    const temp = document.createElement('div');
    temp.innerHTML = html.trim();
    const footer = temp.firstElementChild;
    root.replaceWith(footer);
    return;
  }
  root.innerHTML = html;
}
