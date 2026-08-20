import type { Middleware } from "@reduxjs/toolkit";
import { clearGuestCart, writeGuestCart } from "@/lib/guest-cart";
import {
  addToCart,
  clearCart,
  hydrateGuestCart,
  removeFromCart,
  setQuantity,
} from "@/store/slices/cartSlice";
import type { rootReducer } from "@/store/rootReducer";

type RootState = ReturnType<typeof rootReducer>;

const GUEST_PERSIST_ACTIONS = [addToCart, removeFromCart, setQuantity] as const;

/** Sync guest cart Redux mutations to localStorage when the user is not signed in. */
export const guestCartMiddleware: Middleware<object, RootState> =
  (store) => (next) => (action) => {
    const result = next(action);

    if (hydrateGuestCart.match(action)) {
      return result;
    }

    const isAuthenticated = store.getState().user.isAuthenticated;

    if (!isAuthenticated && clearCart.match(action)) {
      clearGuestCart();
      return result;
    }

    if (
      !isAuthenticated &&
      GUEST_PERSIST_ACTIONS.some((matcher) => matcher.match(action))
    ) {
      writeGuestCart(store.getState().cart.lines);
    }

    return result;
  };
