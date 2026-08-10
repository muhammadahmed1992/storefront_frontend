import { apiClient } from "@/services/apiClient";
import { ENDPOINTS } from "@/services/endpoints";
import { unwrap, type ApiEnvelope } from "@/services/helpers";
import type {
  CreateOrderPayload,
  OrderCreated,
  OrderPreview,
  OrderPreviewPayload,
  PromotionValidation,
} from "@/lib/api-types";

/**
 * Checkout flow: POST /orders/preview for backend-computed totals, then
 * POST /orders with the previewed total as expectedTotal (COD only).
 * One-shot calls — checkout keeps local state, no Redux slice needed.
 */

export async function previewOrder(
  payload: OrderPreviewPayload
): Promise<OrderPreview> {
  const response = await apiClient.post<ApiEnvelope<OrderPreview>>(
    ENDPOINTS.ORDERS_PREVIEW,
    payload
  );
  return unwrap(response);
}

export async function createOrder(
  payload: CreateOrderPayload
): Promise<OrderCreated> {
  const response = await apiClient.post<ApiEnvelope<OrderCreated>>(
    ENDPOINTS.ORDERS,
    payload
  );
  return unwrap(response);
}

export async function validatePromotion(payload: {
  promoCode: string;
  items?: OrderPreviewPayload["items"];
}): Promise<PromotionValidation> {
  const response = await apiClient.post<ApiEnvelope<PromotionValidation>>(
    ENDPOINTS.PROMOTIONS_VALIDATE,
    payload
  );
  return unwrap(response);
}
