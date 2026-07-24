/** Static footer link groups — future CMS/admin can replace this data. */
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
    title: 'Buyers',
    links: [
      { label: 'Find products', href: '/products', spa: true },
      { label: 'Registration', href: '#' },
      { label: 'Partnerships', href: '#' },
      { label: 'Gift vouchers', href: '#' },
    ],
  },
  {
    title: 'Help',
    links: [
      { label: 'Contact us', href: '#' },
      { label: 'Live chat', href: '#' },
      { label: 'Documentation', href: '#' },
      { label: 'Shipping info', href: '#' },
    ],
  },
  {
    title: 'Service',
    links: [
      { label: 'Safe purchase', href: '#' },
      { label: 'Logistics', href: '#' },
      { label: 'Refund policy', href: '#' },
      { label: 'Track order', href: '#' },
    ],
  },
  {
    title: 'Region',
    links: [
      { label: '🇵🇰 Pakistan — PKR', href: '#' },
      { label: '🇺🇸 USA — USD', href: '#' },
      { label: '🇬🇧 UK — GBP', href: '#' },
      { label: '🇸🇦 GCC — SAR', href: '#' },
    ],
  },
];

export const FOOTER_COPYRIGHT = 'Copyright © 2026 StoreFront. All rights reserved.';

/**
 * Render storefront footer HTML.
 * @param {{ groups?: typeof FOOTER_LINK_GROUPS, copyright?: string }} [data]
 */
export function renderFooter(data = {}) {
  const groups = data.groups || FOOTER_LINK_GROUPS;
  const copyright = data.copyright || FOOTER_COPYRIGHT;

  const columns = groups.map((group) => `
    <div>
      <h6 class="mb-3">${group.title}</h6>
      <ul class="nav nav-col gap-2">
        ${group.links.map((link) => {
    const spa = link.spa ? ' data-spa' : '';
    return `<li><a href="${link.href}"${spa}>${link.label}</a></li>`;
  }).join('')}
      </ul>
    </div>`).join('');

  return `
<footer class="bg-neutral-100 border-top" id="spa-footer">
  <section class="py-12 links-secondary container d-grid gap-5 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
    ${columns}
  </section>
  <hr class="my-0">
  <section class="text-center py-6">
    <p class="fs-sm text-secondary">${copyright}</p>
  </section>
</footer>`;
}

/** Mount footer into #spa-footer-slot or replace #spa-footer inner content. */
export function mountFooter(root = document.getElementById('spa-footer')) {
  if (!root) return;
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
