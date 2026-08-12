"use client";

import { Children, useState, type ReactNode } from "react";
import { useKeenSlider } from "keen-slider/react";
import type { KeenSliderPlugin } from "keen-slider/react";
import "keen-slider/keen-slider.min.css";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";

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
  /** Navigation UI — defaults to side arrows for product carousels. */
  controls?: "arrows" | "dots";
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
  controls = "arrows",
  className = "",
  ariaLabel = "carousel",
}: CarouselProps) {
  const slideCount = Children.count(children);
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

      {loaded && controls === "arrows" && (
        <>
          <button
            type="button"
            aria-label="Previous slides"
            disabled={!loop && current === 0}
            onClick={() => instanceRef.current?.prev()}
            className="carousel-nav-btn btn btn-default btn-icon absolute top-1/2 left-2 z-10 -translate-y-1/2 rounded-full shadow-card disabled:pointer-events-none disabled:opacity-0 max-md:hidden"
          >
            <ChevronLeftIcon aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Next slides"
            disabled={!loop && current >= maxIdx}
            onClick={() => instanceRef.current?.next()}
            className="carousel-nav-btn btn btn-default btn-icon absolute top-1/2 right-2 z-10 -translate-y-1/2 rounded-full shadow-card disabled:pointer-events-none disabled:opacity-0 max-md:hidden"
          >
            <ChevronRightIcon aria-hidden />
          </button>
        </>
      )}

      {loaded && controls === "dots" && slideCount > 1 && (
        <div
          className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 sm:bottom-4"
          role="tablist"
          aria-label="Slide pagination"
        >
          {Array.from({ length: slideCount }, (_, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-label={`Go to slide ${index + 1}`}
              aria-selected={current === index}
              onClick={() => instanceRef.current?.moveToIdx(index)}
              className={`h-2 rounded-full transition-all duration-200 ${
                current === index
                  ? "w-6 bg-primary"
                  : "w-2 bg-neutral-400/80 hover:bg-neutral-500"
              }`.trim()}
            />
          ))}
        </div>
      )}
    </div>
  );
}
