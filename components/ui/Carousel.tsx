"use client";

import { Children, useState, type ReactNode } from "react";
import { useKeenSlider } from "keen-slider/react";
import type { KeenSliderPlugin } from "keen-slider/react";
import "keen-slider/keen-slider.min.css";

interface PerView {
  base: number;
  sm?: number;
  md?: number;
  lg?: number;
}

interface CarouselProps {
  children: ReactNode;
  /** Slides visible per breakpoint (breakpoints follow the theme: 641/921/1201). */
  perView?: PerView;
  /** Gap between slides in px. */
  spacing?: number;
  /** Advance automatically (pauses on hover). */
  autoplay?: boolean;
  autoplayInterval?: number;
  loop?: boolean;
  className?: string;
  ariaLabel?: string;
}

/** Pauses on hover, resumes after interaction. */
const autoplayPlugin =
  (interval: number): KeenSliderPlugin =>
  (slider) => {
    let timeout: ReturnType<typeof setTimeout>;
    let mouseOver = false;
    const clear = () => clearTimeout(timeout);
    const schedule = () => {
      clear();
      if (!mouseOver) timeout = setTimeout(() => slider.next(), interval);
    };
    slider.on("created", () => {
      slider.container.addEventListener("mouseover", () => {
        mouseOver = true;
        clear();
      });
      slider.container.addEventListener("mouseout", () => {
        mouseOver = false;
        schedule();
      });
      schedule();
    });
    slider.on("dragStarted", clear);
    slider.on("animationEnded", schedule);
    slider.on("updated", schedule);
    slider.on("destroyed", clear);
  };

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {direction === "left" ? <path d="m15 18-6-6 6-6" /> : <path d="m9 18 6-6-6-6" />}
    </svg>
  );
}

/**
 * Generic horizontal slider. Pass slides as children; layout classes for
 * slide content go on the children themselves.
 */
export default function Carousel({
  children,
  perView = { base: 2, md: 3, lg: 4 },
  spacing = 16,
  autoplay = false,
  autoplayInterval = 6000,
  loop = false,
  className = "",
  ariaLabel = "carousel",
}: CarouselProps) {
  const [current, setCurrent] = useState(0);
  const [maxIdx, setMaxIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const smPerView = perView.sm ?? perView.base;
  const mdPerView = perView.md ?? smPerView;
  const lgPerView = perView.lg ?? mdPerView;

  const [sliderRef, instanceRef] = useKeenSlider<HTMLDivElement>(
    {
      loop,
      slides: { perView: perView.base, spacing },
      breakpoints: {
        "(min-width: 641px)": { slides: { perView: smPerView, spacing } },
        "(min-width: 921px)": { slides: { perView: mdPerView, spacing } },
        "(min-width: 1201px)": { slides: { perView: lgPerView, spacing } },
      },
      slideChanged(slider) {
        setCurrent(slider.track.details.rel);
      },
      created(slider) {
        setLoaded(true);
        setMaxIdx(slider.track.details.maxIdx);
      },
      optionsChanged(slider) {
        setMaxIdx(slider.track.details.maxIdx);
      },
    },
    autoplay ? [autoplayPlugin(autoplayInterval)] : []
  );

  return (
    <div
      className={`carousel relative ${className}`.trim()}
      role="region"
      aria-label={ariaLabel}
      style={
        {
          "--carousel-pv-base": perView.base,
          "--carousel-pv-sm": smPerView,
          "--carousel-pv-md": mdPerView,
          "--carousel-pv-lg": lgPerView,
        } as React.CSSProperties
      }
    >
      <div ref={sliderRef} className="keen-slider">
        {Children.map(children, (child) => (
          <div className="keen-slider__slide">{child}</div>
        ))}
      </div>

      {loaded && (
        <>
          <button
            type="button"
            aria-label="Previous slides"
            disabled={!loop && current === 0}
            onClick={() => instanceRef.current?.prev()}
            className="btn btn-default btn-icon rounded-full shadow-card absolute top-1/2 -translate-y-1/2 -left-4 z-10 disabled:opacity-0 disabled:pointer-events-none"
          >
            <ChevronIcon direction="left" />
          </button>
          <button
            type="button"
            aria-label="Next slides"
            disabled={!loop && current >= maxIdx}
            onClick={() => instanceRef.current?.next()}
            className="btn btn-default btn-icon rounded-full shadow-card absolute top-1/2 -translate-y-1/2 -right-4 z-10 disabled:opacity-0 disabled:pointer-events-none"
          >
            <ChevronIcon direction="right" />
          </button>
        </>
      )}
    </div>
  );
}
