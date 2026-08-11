"use client";

import { useEffect, useState } from "react";
import MediaImage from "@/components/ui/MediaImage";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import IconButton, { CountBadge } from "@/components/ui/IconButton";
import { MenuIcon, CloseIcon, GlobeIcon } from "@/components/ui/icons";
import { DURATION, EASE } from "@/lib/animations";
import { useUserActions } from "@/components/layout/useUserActions";
import {
  formatCurrencyLabel,
  useNavigation,
} from "@/components/layout/NavigationContext";
import { resolveMediaUrl } from "@/lib/media";

export default function MobileMenu({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const userActions = useUserActions();
  const { categoryTree, navCategories, currencyCode } = useNavigation();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <div className={className}>
      <IconButton label="Open menu" onClick={() => setOpen(true)}>
        <MenuIcon />
      </IconButton>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURATION / 2, ease: EASE }}
              onClick={close}
              aria-hidden
              className="fixed inset-0 z-50 bg-alpha-6"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Site navigation"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: DURATION / 2, ease: EASE }}
              className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col overflow-y-auto bg-white shadow-dropdown"
            >
              <header className="flex items-center justify-between border-b p-4">
                <Link
                  href="/"
                  onClick={close}
                  className="flex items-center no-underline"
                >
                  <Image
                    src="/images/logo-shape.svg"
                    alt="Brandname logo"
                    width={32}
                    height={32}
                    className="h-8 w-auto"
                  />
                  <span className="ml-1 text-lg font-semibold text-neutral-1000">
                    Brand<span className="text-primary">name</span>
                  </span>
                </Link>
                <IconButton label="Close menu" autoFocus onClick={close}>
                  <CloseIcon />
                </IconButton>
              </header>

              <nav aria-label="Account" className="grid grid-cols-3 gap-1 border-b p-3">
                {userActions.map(({ label, href, Icon, count }) => (
                  <a
                    key={label}
                    href={href}
                    onClick={close}
                    className="flex flex-col items-center gap-1 rounded-base p-2 text-center no-underline text-neutral-700 hover:bg-alpha-1 hover:text-neutral-1000"
                  >
                    <span className="relative">
                      <Icon />
                      <CountBadge count={count} />
                    </span>
                    <span className="text-xs">{label}</span>
                  </a>
                ))}
              </nav>

              <nav aria-label="Main" className="border-b p-3">
                <h6 className="px-3 pb-2 text-sm text-secondary">Menu</h6>
                <ul className="flex flex-col">
                  {navCategories.map((category) => (
                    <li key={category.id}>
                      <Link
                        href={
                          category.slug
                            ? `/categories/${category.slug}`
                            : "/products"
                        }
                        onClick={close}
                        className="nav-link w-full justify-start"
                      >
                        {category.name}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/products?sort=salesCount:desc"
                      onClick={close}
                      className="nav-link w-full justify-start"
                    >
                      Bestsellers
                    </Link>
                  </li>
                </ul>
              </nav>

              <nav aria-label="Categories" className="p-3">
                <h6 className="px-3 pb-2 text-sm text-secondary">Categories</h6>
                <ul className="flex flex-col">
                  {categoryTree.map((category) => (
                    <li key={category.id}>
                      <Link
                        href={
                          category.slug
                            ? `/categories/${category.slug}`
                            : "/products"
                        }
                        onClick={close}
                        className="nav-link w-full justify-start"
                      >
                        {category.imageUrl ? (
                          <MediaImage
                            src={resolveMediaUrl(category.imageUrl)}
                            alt=""
                            width={20}
                            height={20}
                            className="rounded-sm object-cover"
                          />
                        ) : null}
                        {category.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <footer className="mt-auto border-t p-3">
                <span className="nav-link w-full justify-start">
                  <GlobeIcon />
                  {formatCurrencyLabel(currencyCode)}
                </span>
              </footer>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
