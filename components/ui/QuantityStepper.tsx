"use client";

import { MinusIcon, PlusIcon } from "@/components/ui/icons";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Product name for the buttons' accessible labels. */
  label?: string;
}

/** Compact − / value / + control for cart lines and the product page. */
export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label = "quantity",
}: QuantityStepperProps) {
  return (
    <div className="inline-flex items-center rounded-base border bg-white">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="btn btn-icon h-9 w-9 disabled:opacity-40 disabled:pointer-events-none"
      >
        <MinusIcon />
      </button>
      <span aria-live="polite" className="w-8 text-center font-semibold">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="btn btn-icon h-9 w-9 disabled:opacity-40 disabled:pointer-events-none"
      >
        <PlusIcon />
      </button>
    </div>
  );
}
