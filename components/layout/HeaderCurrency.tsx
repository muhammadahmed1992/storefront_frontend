"use client";

import { CoinsIcon } from "@/components/ui/icons";
import {
  formatCurrencyLabel,
  useNavigation,
} from "@/components/layout/NavigationContext";

/** Read-only tenant currency shown alongside header actions (not a selector). */
export default function HeaderCurrency() {
  const { currencyCode } = useNavigation();
  const label = formatCurrencyLabel(currencyCode);

  return (
    <div
      className="flex flex-col items-center p-1 text-center max-sm:hidden"
      aria-label={`Currency: ${label}`}
    >
      <CoinsIcon className="mx-auto text-secondary" />
      <span className="mt-1 max-w-24 truncate text-sm text-secondary lg:max-w-none">
        {label}
      </span>
    </div>
  );
}
