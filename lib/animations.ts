import type { Variants } from "motion/react";

/** Shared easing/duration so every reveal feels consistent. */
export const EASE = [0.25, 0.4, 0.25, 1] as const;
export const DURATION = 0.5;

/** Fade in while rising slightly — default reveal for sections and cards. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION, ease: EASE },
  },
};

/** Plain fade — for elements where movement would be distracting. */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: DURATION, ease: EASE },
  },
};

/** Slight scale-up fade — used for logos and imagery. */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: DURATION, ease: EASE },
  },
};

/**
 * Parent container that staggers its children. Children must declare
 * their own `hidden`/`visible` variants (fadeUp, scaleIn, ...) and will
 * inherit the trigger from this container.
 */
export const staggerContainer = (stagger = 0.08, delay = 0): Variants => ({
  hidden: {},
  visible: {
    transition: { staggerChildren: stagger, delayChildren: delay },
  },
});

/** Default in-view trigger: fire once, when ~20% of the element is visible. */
export const defaultViewport = { once: true, amount: 0.2 } as const;
