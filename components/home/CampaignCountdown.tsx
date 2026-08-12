"use client";

import { useEffect, useState } from "react";
import {
  getCampaignTimeRemaining,
  type CampaignTimeRemaining,
} from "@/lib/campaign-display";

interface CampaignCountdownProps {
  validUntil: string | Date;
  className?: string;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function CountdownUnit({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span
        aria-hidden
        className="min-w-11 rounded-md bg-white/15 px-2 py-1.5 text-center font-mono text-lg font-semibold tabular-nums tracking-wide text-white sm:min-w-12 sm:text-xl"
      >
        {value}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-wider text-white/70 sm:text-xs">
        {label}
      </span>
    </div>
  );
}

export default function CampaignCountdown({
  validUntil,
  className = "",
}: CampaignCountdownProps) {
  const [remaining, setRemaining] = useState<CampaignTimeRemaining | null>(
    () => getCampaignTimeRemaining(validUntil)
  );

  useEffect(() => {
    setRemaining(getCampaignTimeRemaining(validUntil));
    const timer = window.setInterval(() => {
      setRemaining(getCampaignTimeRemaining(validUntil));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [validUntil]);

  if (!remaining || remaining.expired) {
    return (
      <p className={`text-sm text-white/80 ${className}`.trim()}>
        Offer has ended
      </p>
    );
  }

  return (
    <div className={className}>
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/75 sm:text-sm">
        Offer ends in
      </p>
      <div
        className="flex flex-wrap items-start gap-1.5 sm:gap-2.5"
        role="timer"
        aria-live="polite"
        aria-label={`Offer ends in ${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, and ${remaining.seconds} seconds`}
      >
        {remaining.days > 0 && (
          <>
            <CountdownUnit value={pad(remaining.days)} label="Days" />
            <span aria-hidden className="mt-2 text-lg font-light text-white/50">
              :
            </span>
          </>
        )}
        <CountdownUnit value={pad(remaining.hours)} label="Hrs" />
        <span aria-hidden className="mt-2 text-lg font-light text-white/50">
          :
        </span>
        <CountdownUnit value={pad(remaining.minutes)} label="Min" />
        <span aria-hidden className="mt-2 text-lg font-light text-white/50">
          :
        </span>
        <CountdownUnit value={pad(remaining.seconds)} label="Sec" />
      </div>
    </div>
  );
}
