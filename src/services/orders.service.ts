import { apiClient } from '@/lib/apiClient';
import { CreateOrderResponse, OrderType, OrdersApiResponse } from '@/types/orders.type';
import {
  EditReviewPayload,
  EditReviewResponse,
  OrderReviewResponse,
  SubmitReviewPayload,
  SubmitReviewResponse,
} from '@/types/review.type';

type OrdersResponseLike =
  | OrdersApiResponse
  | { data: OrderType }
  | OrderType[]
  | OrderType;

type OrdersQueryParams = {
  page?: number;
  limit?: number;
  status?: string | string[];
};

const emptyPagination: OrdersApiResponse['pagination'] = {
  page: 1,
  limit: 0,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

const emptyFilters: OrdersApiResponse['filters'] = {
  status: null,
  email: null,
  sortBy: 'createdAt',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function buildQueryString(params: OrdersQueryParams & { ref?: string }) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        searchParams.append(key, String(item));
      }
    } else {
      searchParams.set(key, String(value));
    }
  }

  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

function normalizeOrdersResponse(response: OrdersResponseLike): OrdersApiResponse {
  if (isRecord(response) && Array.isArray(response.data)) {
    const responseRecord = response as Record<string, unknown>;
    const pagination = isRecord(responseRecord['pagination'])
      ? (responseRecord['pagination'] as OrdersApiResponse['pagination'])
      : emptyPagination;
    const filters = isRecord(responseRecord['filters'])
      ? (responseRecord['filters'] as OrdersApiResponse['filters'])
      : emptyFilters;

    return {
      data: response.data,
      pagination,
      filters,
    };
  }

  if (Array.isArray(response)) {
    return {
      data: response,
      pagination: { ...emptyPagination, limit: response.length, total: response.length },
      filters: emptyFilters,
    };
  }

  const order = isRecord(response) && isRecord(response.data) ? response.data : response;
  const data = isRecord(order) ? [order as unknown as OrderType] : [];

  return {
    data,
    pagination: { ...emptyPagination, limit: data.length, total: data.length },
    filters: emptyFilters,
  };
}

function normalizeOrderResponse(response: OrdersResponseLike): OrderType | null {
  if (isRecord(response) && Array.isArray(response.data)) {
    return response.data[0] ?? null;
  }

  if (Array.isArray(response)) {
    return response[0] ?? null;
  }

  const order = isRecord(response) && isRecord(response.data) ? response.data : response;
  return isRecord(order) ? (order as unknown as OrderType) : null;
}

export async function getCustomerOrders(params: OrdersQueryParams = {}): Promise<OrdersApiResponse> {
  const response = await apiClient.get<OrdersResponseLike>(
    `/customer/orders/${buildQueryString(params)}`,
  );
  return normalizeOrdersResponse(response);
}

export async function getCustomerOrder(id: string): Promise<OrderType | null> {
  const response = await apiClient.get<OrdersResponseLike>(`/customer/orders/${id}`);
  return normalizeOrderResponse(response);
}

export async function cancelCustomerOrder(id: string): Promise<OrderType | null> {
  const response = await apiClient.patch<OrdersResponseLike>(`/customer/orders/${id}/cancel`);
  return normalizeOrderResponse(response);
}

export async function submitOrderReview(
  orderId: string,
  payload: SubmitReviewPayload,
): Promise<SubmitReviewResponse> {
  return apiClient.post<SubmitReviewResponse, SubmitReviewPayload>(
    `/customer/orders/${orderId}/review`,
    payload,
  );
}

export async function getOrderReview(orderId: string): Promise<OrderReviewResponse> {
  return apiClient.get<OrderReviewResponse>(`/customer/orders/${orderId}/review`);
}

export async function editOrderReview(
  reviewId: string,
  payload: EditReviewPayload,
): Promise<EditReviewResponse> {
  return apiClient.patch<EditReviewResponse>(`/customer/reviews/${reviewId}`, payload);
}

export async function createMayaCheckoutForOrder(orderId: string): Promise<CreateOrderResponse> {
  return apiClient.post<CreateOrderResponse>(`/paymaya/checkout/${orderId}?useQrPh=true`);
}

export async function getGuestOrder(
  referenceNumber: string,
  params: OrdersQueryParams = {},
): Promise<OrdersApiResponse> {
  const response = await apiClient.get<OrdersResponseLike>(
    `/customer/orders/guest${buildQueryString({
      ref: referenceNumber.trim(),
      ...params,
    })}`,
  );
  return normalizeOrdersResponse(response);
}

export type DeliveryFeeEstimateParams = {
  branchId: string;
  lat: number;
  lng: number;
  customerBarangayCode?: string;
  itemSubtotalAmount?: number;
};

export type DeliveryFeeEstimateResponse = {
  distanceKm: number;
  billableKm: number;
  deliveryFee: number;
  freeDeliveryEligible: boolean;
  effectiveDeliveryFee: number;
  freeDeliveryApplied: boolean;
  freeDeliveryReason?: string;
  recommendedBranch?: {
    id: string;
    name: string;
    code: string;
    distanceKm: number;
    estimate: DeliveryFeeEstimateResponse;
  };
  deliveryUnavailable?: boolean;
};

export async function getDeliveryFeeEstimate(
  params: DeliveryFeeEstimateParams,
): Promise<DeliveryFeeEstimateResponse | null> {
  // Detect expo-location mock coordinates (Silicon Valley area in development mode)
  const isSiliconValley =
    params.lat > 37.0 && params.lat < 38.0 &&
    params.lng > -123.0 && params.lng < -121.0;

  if (isSiliconValley) {
    console.warn('[getDeliveryFeeEstimate] Mock/expo dev coordinates detected. Skipping API call.');
    return {
      distanceKm: 0,
      billableKm: 0,
      deliveryFee: 0,
      freeDeliveryEligible: false,
      freeDeliveryApplied: false,
      effectiveDeliveryFee: 0,
      freeDeliveryReason: 'Please pin your delivery location on the map instead of using current location in development mode.',
      deliveryUnavailable: true,
    };
  }

  const body: {
    branchId: string;
    coordinates: { lat: number; lng: number };
    customerBarangayCode?: string;
    itemSubtotalAmount?: number;
  } = {
    branchId: params.branchId,
    coordinates: { lat: params.lat, lng: params.lng },
  };

  if (params.customerBarangayCode) {
    body.customerBarangayCode = params.customerBarangayCode;
  }
  if (params.itemSubtotalAmount !== undefined) {
    body.itemSubtotalAmount = params.itemSubtotalAmount;
  }

  console.log('[getDeliveryFeeEstimate] Request:', JSON.stringify(body, null, 2));

  const response = await apiClient.post<{ data: DeliveryFeeEstimateResponse }>(
    '/customer/delivery-fee/estimate',
    body,
  );

  console.log('[getDeliveryFeeEstimate] Response:', JSON.stringify(response, null, 2));

  return (response as { data: DeliveryFeeEstimateResponse })?.data ?? null;
}

// ---------------------------------------------------------------------------
// Checkout Estimate — unified pricing (service charge, discounts, tax, delivery)
// ---------------------------------------------------------------------------

export type CheckoutEstimateParams = {
  branchId: string;
  fulfillmentType: string;
  items: {
    _id: string;
    quantity: number;
    modifierSelections?: {
      groupId: string;
      groupName: string;
      isMain: boolean;
      linkedToGroupId: string | null;
      required: boolean;
      minSelect: number;
      maxSelect: number;
      maxQty: number;
      items: {
        productId: string;
        name: string;
        label: string | null;
        upgradePrice: number;
        quantity: number;
        isIncluded?: boolean;
      }[];
    }[];
  }[];
  shippingAddress?: {
    coordinates?: { lat: number; lng: number };
    barangayCode?: string;
  };
  applyPromoCardDiscount?: boolean;
  voucherDiscountAmount?: number;
};

export type CheckoutEstimateResponse = {
  vatableSales: number;
  vatAmount: number;
  totalAmount: number;
  subtotalAmount: number;
  discountAmount: number;
  productDiscountAmount: number;
  orderDiscountAmount: number;
  voucherDiscountAmount: number;
  serviceChargeAmount: number;
  deliveryFeeAmount: number;
  rawDeliveryFee?: number;
  deliveryDistanceKm?: number;
  deliveryBillableKm?: number;
  freeDeliveryApplied?: boolean;
  deliveryUnavailable?: boolean;
  promoCardApplied?: boolean;
  discountCode?: string;
  productDiscountPromotions?: {
    promotionId: string;
    name: string;
    productId: string;
    productName: string;
    discountAmount: number;
  }[];
  orderDiscountPromotionId?: string;
  orderDiscountPromotionName?: string;
};

export async function getCheckoutEstimate(
  params: CheckoutEstimateParams,
): Promise<CheckoutEstimateResponse | null> {
  const response = await apiClient.post<{ data: CheckoutEstimateResponse }>(
    '/customer/checkout/estimate',
    params,
  );

  return (response as { data: CheckoutEstimateResponse })?.data ?? null;
}
