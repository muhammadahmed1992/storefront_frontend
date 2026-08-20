import { createAsyncThunk } from "@reduxjs/toolkit";
import { getErrorMessage } from "@/services/helpers";
import { previewOrder } from "@/services/orders";
import type { OrderItemInput, OrderPreview } from "@/lib/api-types";

export const previewCart = createAsyncThunk<
  OrderPreview | null,
  { items: OrderItemInput[]; promoCode?: string | null },
  { rejectValue: string }
>("cart/preview", async ({ items, promoCode }, { rejectWithValue }) => {
  if (items.length === 0) return null;

  try {
    return await previewOrder({
      items,
      promoCode: promoCode ?? undefined,
    });
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
