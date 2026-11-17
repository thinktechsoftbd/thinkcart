"use client";

import { MinusIcon, PlusIcon } from "./Icons";

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  size = "md",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const box = size === "sm" ? "h-8 w-8" : "h-11 w-11";
  return (
    <div className="inline-flex items-center rounded-full border border-zinc-300 bg-white">
      <button
        type="button"
        className={`${box} grid place-items-center rounded-full text-zinc-700 hover:text-brand-700 disabled:opacity-40`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <MinusIcon size={size === "sm" ? 14 : 18} />
      </button>
      <span className={`${size === "sm" ? "w-7 text-sm" : "w-10"} text-center font-semibold tabular-nums`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${box} grid place-items-center rounded-full text-zinc-700 hover:text-brand-700 disabled:opacity-40`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <PlusIcon size={size === "sm" ? 14 : 18} />
      </button>
    </div>
  );
}
