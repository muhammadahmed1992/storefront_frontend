"use client";

import type { ReactNode } from "react";
import { motion, type Variants } from "motion/react";
import { fadeUp, staggerContainer, defaultViewport } from "@/lib/animations";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Animation variants; defaults to fadeUp. */
  variants?: Variants;
  /** Delay in seconds before the animation starts. */
  delay?: number;
  /** How much of the element must be visible to trigger (0–1). */
  amount?: number;
}

/** Animates its children into view once, when scrolled into the viewport. */
export function Reveal({
  children,
  className,
  variants = fadeUp,
  delay = 0,
  amount = defaultViewport.amount,
}: RevealProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={variants}
      transition={delay ? { delay } : undefined}
    >
      {children}
    </motion.div>
  );
}

interface RevealGroupProps {
  children: ReactNode;
  className?: string;
  /** Delay between each child's animation, in seconds. */
  stagger?: number;
  delay?: number;
  amount?: number;
}

/**
 * In-view trigger that staggers its <RevealItem> children.
 * Apply layout classes (grid/flex) via className.
 */
export function RevealGroup({
  children,
  className,
  stagger = 0.08,
  delay = 0,
  amount = defaultViewport.amount,
}: RevealGroupProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={staggerContainer(stagger, delay)}
    >
      {children}
    </motion.div>
  );
}

interface RevealItemProps {
  children: ReactNode;
  className?: string;
  variants?: Variants;
}

/** Child of <RevealGroup>: inherits the group's trigger and staggers in. */
export function RevealItem({
  children,
  className,
  variants = fadeUp,
}: RevealItemProps) {
  return (
    <motion.div className={className} variants={variants}>
      {children}
    </motion.div>
  );
}
