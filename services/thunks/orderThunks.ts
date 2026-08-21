import { createAsyncThunk } from "@reduxjs/toolkit";
import { fetchMyOrders } from "@/services/orders";
import type { OrderListItem } from "@/lib/order-detail";
import { getErrorMessage } from "@/services/helpers";

export const loadMyOrders = createAsyncThunk<
  { items: OrderListItem[]; page: number; totalPages: number },
  { page?: number; pageSize?: number },
  { rejectValue: string }
>("orders/loadMine", async ({ page = 1, pageSize = 20 }, { rejectWithValue }) => {
  try {
    const result = await fetchMyOrders(page, pageSize);
    return {
      items: result.items,
      page: result.pagination.page,
      totalPages: result.pagination.totalPages,
    };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});
