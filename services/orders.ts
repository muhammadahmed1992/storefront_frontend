import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import { unwrap, type ApiEnvelope } from "@/services/helpers";
import { normalizeOrderDetail, type OrderDetail } from "@/lib/order-detail";
import { normalizeOrderPreview } from "@/lib/order-preview";
import type {
  CreateOrderPayload,
  OrderPreview,
  OrderPreviewPayload,
} from "@/lib/api-types";

/**
 * Checkout flow: POST /orders/preview for backend-computed totals, then
 * POST /orders with the previewed total as expectedTotal (COD only).
 */

export async function previewOrder(
  payload: OrderPreviewPayload
): Promise<OrderPreview> {
  const response = await apiClient.post<ApiEnvelope<Record<string, unknown>>>(
    ENDPOINTS.ORDERS_PREVIEW,
    {
      items: payload.items,
      promoCode: payload.promoCode,
    }
  );
  return normalizeOrderPreview(unwrap(response));
}

export async function createOrder(
  payload: CreateOrderPayload
): Promise<OrderDetail> {
  const response = await apiClient.post<ApiEnvelope<Record<string, unknown>>>(
    ENDPOINTS.ORDERS,
    payload
  );
  return normalizeOrderDetail(unwrap(response));
}

export async function fetchMyOrder(orderNumber: string): Promise<OrderDetail> {
  const response = await apiClient.get<ApiEnvelope<Record<string, unknown>>>(
    ENDPOINTS.ORDER_MINE(orderNumber)
  );
  return normalizeOrderDetail(unwrap(response));
}
