import {
  createListenerMiddleware,
  isAnyOf,
  type TypedStartListening,
  type UnknownAction,
} from "@reduxjs/toolkit";
import { toast } from "@/lib/toast";
import { getUserFacingErrorMessage } from "@/services/helpers";
import {
  addCartItem,
  applyPromoCode,
  removeCartItem,
} from "@/services/thunks/cartThunks";
import { login, logout } from "@/services/thunks/userThunks";
import {
  addToWishlistApi,
  removeFromWishlistApi,
  toggleWishlistApi,
} from "@/services/thunks/wishlistThunks";
import type { AppDispatch, RootState } from "@/store";

export const feedbackListener = createListenerMiddleware();

type AppStartListening = TypedStartListening<RootState, AppDispatch>;
const startListening = feedbackListener.startListening as AppStartListening;

function rejectedMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "string" && payload.trim()) {
    return getUserFacingErrorMessage({ message: payload }, fallback);
  }
  return getUserFacingErrorMessage(payload, fallback);
}

function getPayload(action: UnknownAction): unknown {
  return "payload" in action ? action.payload : undefined;
}

function getMetaArg<T>(action: UnknownAction): T | undefined {
  if ("meta" in action && action.meta && typeof action.meta === "object") {
    const meta = action.meta as { arg?: T };
    return meta.arg;
  }
  return undefined;
}

startListening({
  matcher: isAnyOf(addCartItem.fulfilled),
  effect: () => {
    toast.success("Added to cart");
  },
});

startListening({
  matcher: isAnyOf(removeCartItem.fulfilled),
  effect: () => {
    toast.success("Removed from cart");
  },
});

startListening({
  matcher: isAnyOf(addCartItem.rejected, removeCartItem.rejected),
  effect: (action) => {
    toast.error(
      rejectedMessage(
        getPayload(action),
        "Unable to update your cart. Please try again."
      )
    );
  },
});

startListening({
  matcher: isAnyOf(applyPromoCode.fulfilled),
  effect: (action) => {
    const arg = getMetaArg<{ promoCode: string }>(action);
    const code = arg?.promoCode ?? "Promo code";
    toast.success(`Promo code "${code}" applied`);
  },
});

startListening({
  matcher: isAnyOf(applyPromoCode.rejected),
  effect: (action) => {
    toast.error(
      rejectedMessage(getPayload(action), "This promo code is not valid.")
    );
  },
});

startListening({
  matcher: isAnyOf(toggleWishlistApi.fulfilled),
  effect: (action) => {
    const payload = getPayload(action) as { inWishlist?: boolean } | undefined;
    toast.success(
      payload?.inWishlist ? "Added to wishlist" : "Removed from wishlist"
    );
  },
});

startListening({
  matcher: isAnyOf(addToWishlistApi.fulfilled),
  effect: () => {
    toast.success("Added to wishlist");
  },
});

startListening({
  matcher: isAnyOf(removeFromWishlistApi.fulfilled),
  effect: () => {
    toast.success("Removed from wishlist");
  },
});

startListening({
  matcher: isAnyOf(
    toggleWishlistApi.rejected,
    addToWishlistApi.rejected,
    removeFromWishlistApi.rejected
  ),
  effect: (action) => {
    toast.error(
      rejectedMessage(
        getPayload(action),
        "Unable to update your wishlist. Please try again."
      )
    );
  },
});

startListening({
  matcher: isAnyOf(login.fulfilled),
  effect: () => {
    toast.success("Signed in successfully");
  },
});

startListening({
  matcher: isAnyOf(logout.fulfilled),
  effect: () => {
    toast.success("Signed out");
  },
});
