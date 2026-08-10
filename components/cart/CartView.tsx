"use client";

import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import EmptyState from "@/components/ui/EmptyState";
import IconButton from "@/components/ui/IconButton";
import QuantityStepper from "@/components/ui/QuantityStepper";
import PromoCodeBox from "@/components/cart/PromoCodeBox";
import { CartIcon, TrashIcon } from "@/components/ui/icons";
import { formatMoney, parsePrice } from "@/lib/product-display";
import type { OrderItemInput } from "@/lib/api-types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearCart,
  removeFromCart,
  selectCartLines,
  selectCartSubtotal,
  selectCurrency,
  setQuantity,
} from "@/store/slices";

/** Cart page body: /cart — client-side lines; totals confirmed at checkout. */
export default function CartView() {
  const dispatch = useAppDispatch();
  const lines = useAppSelector(selectCartLines);
  const subtotal = useAppSelector(selectCartSubtotal);
  const currencyCode = useAppSelector(selectCurrency);

  const orderItems: OrderItemInput[] = lines
    .filter((line) => line.productId != null)
    .map((line) => ({
      productId: line.productId as number,
      variantId: line.variantId,
      quantity: line.quantity,
    }));

  return (
    <section className="my-5">
      <Container>
        <header className="mb-6">
          <h3>Shopping cart</h3>
          <p className="text-secondary">
            {lines.length === 0
              ? "Nothing here yet"
              : `${lines.length} ${lines.length === 1 ? "product" : "products"} in your cart`}
          </p>
        </header>

        {lines.length === 0 ? (
          <EmptyState
            icon={<CartIcon />}
            title="Your cart is empty"
            message="Browse the catalog and add products you like."
            ctaLabel="Browse products"
            ctaHref="/products"
          />
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
            <div className="card divide-y">
              {lines.map((line) => {
                const href = `/products/${line.productId ?? line.id}`;
                return (
                  <div
                    key={line.id}
                    className="flex flex-wrap items-center gap-4 p-4"
                  >
                    <Link
                      href={href}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-base border bg-neutral-100"
                    >
                      <Image
                        src={line.image}
                        alt={line.name}
                        width={80}
                        height={80}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={href}
                        className="block truncate no-underline text-inherit hover:text-primary"
                      >
                        {line.name}
                      </Link>
                      {line.sku && (
                        <p className="text-xs text-secondary">SKU: {line.sku}</p>
                      )}
                      <p className="text-sm text-secondary">
                        {line.price}
                        {line.oldPrice && (
                          <del className="ml-2">{line.oldPrice}</del>
                        )}
                      </p>
                    </div>
                    <QuantityStepper
                      value={line.quantity}
                      onChange={(value) =>
                        dispatch(setQuantity({ id: line.id, quantity: value }))
                      }
                      label={`quantity of ${line.name}`}
                    />
                    <strong className="w-20 text-right">
                      {formatMoney(
                        parsePrice(line.price) * line.quantity,
                        currencyCode
                      )}
                    </strong>
                    <IconButton
                      label={`Remove ${line.name} from cart`}
                      onClick={() => dispatch(removeFromCart(line.id))}
                    >
                      <TrashIcon />
                    </IconButton>
                  </div>
                );
              })}

              <div className="flex justify-end p-4">
                <button
                  type="button"
                  onClick={() => dispatch(clearCart())}
                  className="btn btn-default"
                >
                  <TrashIcon />
                  Clear cart
                </button>
              </div>
            </div>

            <aside className="card grid gap-4 p-5">
              <h5>Order summary</h5>
              <PromoCodeBox items={orderItems} />
              <dl className="grid gap-2">
                <div className="flex justify-between">
                  <dt className="text-secondary">Subtotal</dt>
                  <dd>{formatMoney(subtotal, currencyCode)}</dd>
                </div>
                <p className="text-sm text-secondary">
                  Shipping and discounts are calculated at checkout.
                </p>
              </dl>
              <Link href="/checkout" className="btn btn-primary btn-lg w-full">
                Proceed to checkout
              </Link>
              <Link href="/products" className="btn btn-default w-full">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </Container>
    </section>
  );
}
