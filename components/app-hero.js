import { SPA } from './nav-catalog.js';

/**
 * <app-hero> Web Component
 *
 * Attributes:
 *   headline   – main heading text
 *   subline    – secondary paragraph
 *   cta-label  – button label
 *   cta-href   – button link
 *   image      – hero image URL
 *   theme      – "light" | "dark" (default "dark")
 */

class AppHero extends HTMLElement {
  static get observedAttributes() {
    return ['headline', 'subline', 'cta-label', 'cta-href', 'image', 'theme'];
  }

  connectedCallback() { this._render(); }
  attributeChangedCallback() { this._render(); }

  _render() {
    const headline  = this.getAttribute('headline')  || 'Premium Skincare & Beauty';
    const subline   = this.getAttribute('subline')   || 'Discover Pharmaceris, Rivaj and exclusive stationery — all in one place.';
    const ctaLabel  = this.getAttribute('cta-label') || 'Shop Now';
    const ctaHref   = this.getAttribute('cta-href')  || SPA.products();
    const image     = this.getAttribute('image')     || '';
    const theme     = this.getAttribute('theme')     || 'dark';
    const isDark    = theme === 'dark';

    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        * { box-sizing: border-box; margin: 0; padding: 0; }

        .hero {
          position: relative;
          min-height: 520px;
          display: flex;
          align-items: center;
          overflow: hidden;
          background: ${isDark ? '#1a2a4a' : '#f2f0eb'};
        }
        @media (min-width: 768px) { .hero { min-height: 620px; } }
        @media (min-width: 1024px) { .hero { min-height: 680px; } }

        /* Background image */
        .hero__bg {
          position: absolute;
          inset: 0;
          background-image: ${image ? `url("${image}")` : 'none'};
          background-size: cover;
          background-position: center;
        }
        .hero__bg::after {
          content: '';
          position: absolute;
          inset: 0;
          background: ${isDark
            ? 'linear-gradient(90deg, rgba(26,42,74,.88) 0%, rgba(26,42,74,.4) 100%)'
            : 'linear-gradient(90deg, rgba(242,240,235,.95) 0%, rgba(242,240,235,.6) 100%)'};
        }

        /* Decorative floating orbs */
        .hero__orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(60px);
          opacity: .18;
          pointer-events: none;
        }
        .hero__orb--1 {
          width: 400px; height: 400px;
          background: #b89a5a;
          top: -100px; right: 5%;
        }
        .hero__orb--2 {
          width: 300px; height: 300px;
          background: #4a7c8e;
          bottom: -80px; right: 30%;
        }

        .hero__inner {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 1280px;
          margin: 0 auto;
          padding: 4rem 1rem;
          display: grid;
          grid-template-columns: 1fr;
          gap: 2rem;
          align-items: center;
        }
        @media (min-width: 768px) { .hero__inner { padding: 5rem 2rem; } }
        @media (min-width: 1024px) {
          .hero__inner {
            grid-template-columns: 1fr 1fr;
            padding: 6rem 3rem;
          }
        }

        .hero__content { max-width: 560px; }

        .hero__eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #b89a5a;
          margin-bottom: 1rem;
        }
        .hero__eyebrow::before {
          content: '';
          display: block;
          width: 24px;
          height: 2px;
          background: #b89a5a;
        }

        .hero__headline {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: clamp(2rem, 5vw, 3.5rem);
          font-weight: 700;
          line-height: 1.1;
          color: ${isDark ? '#ffffff' : '#1a2a4a'};
          margin-bottom: 1.25rem;
        }
        .hero__headline em {
          font-style: normal;
          color: #b89a5a;
        }

        .hero__subline {
          font-size: 1.0625rem;
          line-height: 1.65;
          color: ${isDark ? 'rgba(255,255,255,.75)' : '#5a5a5a'};
          margin-bottom: 2rem;
          max-width: 440px;
        }

        .hero__actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.75rem;
          align-items: center;
        }

        .btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.875rem 2rem;
          font-family: inherit;
          font-size: 0.875rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #fff;
          background: #b89a5a;
          border: 2px solid #b89a5a;
          border-radius: 4px;
          text-decoration: none;
          transition: all 150ms;
          cursor: pointer;
        }
        .btn-primary:hover {
          background: #d4b97a;
          border-color: #d4b97a;
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(184,154,90,.35);
        }

        .btn-outline {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.875rem 2rem;
          font-family: inherit;
          font-size: 0.875rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: ${isDark ? '#fff' : '#1a2a4a'};
          background: transparent;
          border: 2px solid ${isDark ? 'rgba(255,255,255,.5)' : '#1a2a4a'};
          border-radius: 4px;
          text-decoration: none;
          transition: all 150ms;
        }
        .btn-outline:hover {
          border-color: ${isDark ? '#fff' : '#1a2a4a'};
          background: ${isDark ? '#fff' : '#1a2a4a'};
          color: ${isDark ? '#1a2a4a' : '#fff'};
        }

        /* Trust badges */
        .hero__trust {
          display: flex;
          flex-wrap: wrap;
          gap: 1.5rem;
          margin-top: 2.5rem;
          padding-top: 2rem;
          border-top: 1px solid ${isDark ? 'rgba(255,255,255,.12)' : '#e0ddd5'};
        }
        .trust-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.8125rem;
          color: ${isDark ? 'rgba(255,255,255,.7)' : '#5a5a5a'};
        }
        .trust-icon {
          width: 32px;
          height: 32px;
          background: ${isDark ? 'rgba(255,255,255,.1)' : '#e0ddd5'};
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 16px;
        }

        /* Right image panel (desktop) */
        .hero__visual {
          display: none;
          position: relative;
        }
        @media (min-width: 1024px) { .hero__visual { display: flex; justify-content: center; align-items: center; } }

        .hero__floating-card {
          position: absolute;
          bottom: -20px;
          left: -20px;
          background: #fff;
          border-radius: 12px;
          padding: 1rem 1.25rem;
          box-shadow: 0 12px 32px rgba(0,0,0,.15);
          display: flex;
          align-items: center;
          gap: 0.75rem;
          min-width: 200px;
        }
        .float-icon {
          width: 40px; height: 40px;
          background: #1a2a4a;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #b89a5a;
          font-size: 1.25rem;
          flex-shrink: 0;
        }
        .float-text { line-height: 1.3; }
        .float-label { font-size: 0.75rem; color: #8a8a8a; }
        .float-value { font-size: 0.875rem; font-weight: 700; color: #1a2a4a; }

        /* Product showcase cards (right side) */
        .product-showcase {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          max-width: 420px;
        }
        .showcase-card {
          background: rgba(255,255,255,.9);
          backdrop-filter: blur(8px);
          border-radius: 12px;
          padding: 1rem;
          text-align: center;
          transition: transform 250ms;
        }
        .showcase-card:hover { transform: translateY(-4px); }
        .showcase-card:nth-child(2) { margin-top: 1.5rem; }
        .showcase-img {
          width: 80px;
          height: 80px;
          object-fit: contain;
          margin: 0 auto 0.5rem;
        }
        .showcase-img-placeholder {
          width: 80px;
          height: 80px;
          background: linear-gradient(135deg, #e0ddd5, #c8c4bc);
          border-radius: 8px;
          margin: 0 auto 0.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2rem;
        }
        .showcase-name {
          font-size: 0.75rem;
          font-weight: 600;
          color: #1a2a4a;
          line-height: 1.3;
          margin-bottom: 0.25rem;
        }
        .showcase-price {
          font-size: 0.75rem;
          color: #b89a5a;
          font-weight: 700;
        }
      </style>

      <section class="hero" aria-label="Hero banner">
        <div class="hero__bg"></div>
        <div class="hero__orb hero__orb--1"></div>
        <div class="hero__orb hero__orb--2"></div>

        <div class="hero__inner">
          <div class="hero__content">
            <span class="hero__eyebrow">New Collection 2026</span>

            <h1 class="hero__headline">
              ${this._parseHeadline(headline)}
            </h1>

            <p class="hero__subline">${subline}</p>

            <div class="hero__actions">
              <a class="btn-primary" href="${ctaHref}">
                ${ctaLabel}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </a>
              <a class="btn-outline" href="${SPA.products({ sort: 'newest' })}">View New Arrivals</a>
            </div>

            <div class="hero__trust">
              <div class="trust-item">
                <div class="trust-icon">🚚</div>
                <span>Free delivery over $50</span>
              </div>
              <div class="trust-item">
                <div class="trust-icon">🔒</div>
                <span>Secure payments</span>
              </div>
              <div class="trust-item">
                <div class="trust-icon">↩️</div>
                <span>30-day returns</span>
              </div>
            </div>
          </div>

          <!-- Desktop visual -->
          <div class="hero__visual">
            <div class="product-showcase">
              <div class="showcase-card">
                <div class="showcase-img-placeholder">🧴</div>
                <div class="showcase-name">Pharmaceris H Shampoo</div>
                <div class="showcase-price">$22.30</div>
              </div>
              <div class="showcase-card">
                <div class="showcase-img-placeholder">💄</div>
                <div class="showcase-name">Rivaj Beauty Cream</div>
                <div class="showcase-price">$18.50</div>
              </div>
              <div class="showcase-card">
                <div class="showcase-img-placeholder">✏️</div>
                <div class="showcase-name">Premium Stationery</div>
                <div class="showcase-price">$12.00</div>
              </div>
              <div class="showcase-card">
                <div class="showcase-img-placeholder">🧪</div>
                <div class="showcase-name">Pharmaceris T Serum</div>
                <div class="showcase-price">$24.16</div>
              </div>
            </div>

            <div class="hero__floating-card">
              <div class="float-icon">⭐</div>
              <div class="float-text">
                <div class="float-label">Customer Rating</div>
                <div class="float-value">4.9 / 5.0 · 12K reviews</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  _parseHeadline(text) {
    return text.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }
}

customElements.define('app-hero', AppHero);
