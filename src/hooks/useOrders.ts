import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import {
  cancelCustomerOrder,
  createMayaCheckoutForOrder,
  editOrderReview,
  getCustomerOrder,
  getCustomerOrders,
  getDeliveryFeeEstimate,
  getGuestOrder,
  getOrderReview,
  submitOrderReview,
  getCheckoutEstimate,
  DeliveryFeeEstimateParams,
  DeliveryFeeEstimateResponse,
  CheckoutEstimateParams,
  CheckoutEstimateResponse,
} from '@/services/orders.service';
import { CreateOrderResponse, OrderType, OrdersApiResponse, ORDER_STATUSES, OrderStatus } from '@/types/orders.type';
import {
  EditReviewPayload,
  EditReviewResponse,
  OrderReviewResponse,
  SubmitReviewPayload,
  SubmitReviewResponse,
} from '@/types/review.type';

const ORDERS_PAGE_SIZE = 20;
const ACTIVE_ORDER_REFETCH_INTERVAL_MS = 10_000;
const ORDERS_REFETCH_INTERVAL_MS = 15_000;

const ACTIVE_ORDER_STATUSES = new Set<OrderStatus>([
  ORDER_STATUSES.PENDING_PAYMENT,
  ORDER_STATUSES.PENDING,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.DISPATCH,
  ORDER_STATUSES.READY_FOR_PICKUP,
]);

function hasActiveOrders(response?: OrdersApiResponse) {
  return response?.data.some((order) => ACTIVE_ORDER_STATUSES.has(order.status)) ?? false;
}

function isActiveOrder(order?: OrderType | null) {
  return order ? ACTIVE_ORDER_STATUSES.has(order.status) : false;
}

type UseOrdersParams =
  | {
      userType: 'customer';
      enabled?: boolean;
      status?: string[];
    }
  | {
      userType: 'guest';
      referenceNumber: string;
      enabled?: boolean;
    };

export function useOrders(params: UseOrdersParams) {
  const enabled = params.enabled ?? true;
  const statusFilter = params.userType === 'customer' ? params.status : undefined;

  return useInfiniteQuery<
    OrdersApiResponse,
    Error,
    InfiniteData<OrdersApiResponse>,
    readonly unknown[],
    number
  >({
    queryKey:
      params.userType === 'customer'
        ? ['orders-infinite', 'customer', statusFilter]
        : ['orders-infinite', 'guest', params.referenceNumber.trim()],
    queryFn: ({ pageParam }) =>
      params.userType === 'customer'
        ? getCustomerOrders({ page: pageParam, limit: ORDERS_PAGE_SIZE, status: statusFilter })
        : getGuestOrder(params.referenceNumber, { page: pageParam, limit: ORDERS_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page, totalPages, hasNextPage } = lastPage.pagination;
      return hasNextPage || page < totalPages ? page + 1 : undefined;
    },
    enabled:
      params.userType === 'customer'
        ? enabled
        : enabled && params.referenceNumber.trim().length > 0,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.pages.some(hasActiveOrders) ? ORDERS_REFETCH_INTERVAL_MS : false,
  });
}

export function useOrder(id?: string) {
  return useQuery<OrderType | null, Error>({
    queryKey: ['order-detail', id],
    queryFn: () => getCustomerOrder(id ?? ''),
    enabled: Boolean(id),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      isActiveOrder(query.state.data) ? ACTIVE_ORDER_REFETCH_INTERVAL_MS : false,
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation<OrderType | null, Error, string>({
    mutationFn: cancelCustomerOrder,
    onSuccess: (order, orderId) => {
      if (order) {
        queryClient.setQueryData<OrderType | null>(['order-detail', orderId], (existing) => {
          if (!existing) return order;

          const patch = Object.fromEntries(
            Object.entries(order).filter(([, value]) => value !== undefined),
          ) as Partial<OrderType>;

          return { ...existing, ...patch };
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['orders-infinite'] });
      void queryClient.invalidateQueries({ queryKey: ['order-detail', orderId] });
    },
  });
}

export function useSubmitReview(orderId?: string) {
  const queryClient = useQueryClient();

  return useMutation<SubmitReviewResponse, Error, SubmitReviewPayload>({
    mutationFn: (payload) => submitOrderReview(orderId ?? '', payload),
    onSuccess: () => {
      if (orderId) {
        void queryClient.invalidateQueries({ queryKey: ['order-detail', orderId] });
      }
      void queryClient.invalidateQueries({ queryKey: ['orders-infinite'] });
      void queryClient.invalidateQueries({ queryKey: ['order-summary'] });
    },
  });
}

const orderReviewKeys = {
  detail: (orderId: string) => ['orderReview', orderId] as const,
};

export function useGetOrderReview(orderId?: string, enabled?: boolean) {
  return useQuery<OrderReviewResponse, Error>({
    queryKey: orderReviewKeys.detail(orderId ?? ''),
    queryFn: () => getOrderReview(orderId ?? ''),
    enabled: (enabled ?? true) && Boolean(orderId),
    staleTime: 30_000,
    retry: 1,
  });
}

export function useEditReview() {
  const queryClient = useQueryClient();

  return useMutation<EditReviewResponse, Error, { reviewId: string; payload: EditReviewPayload; orderId?: string }>({
    mutationFn: ({ reviewId, payload }) => editOrderReview(reviewId, payload),
    onSuccess: (_data, variables) => {
      if (variables.orderId) {
        void queryClient.invalidateQueries({ queryKey: orderReviewKeys.detail(variables.orderId) });
        void queryClient.invalidateQueries({ queryKey: ['order-detail', variables.orderId] });
      }
      void queryClient.invalidateQueries({ queryKey: ['orders-infinite'] });
    },
  });
}

export function useCreateMayaCheckout() {
  const queryClient = useQueryClient();

  return useMutation<CreateOrderResponse, Error, string>({
    mutationFn: createMayaCheckoutForOrder,
    onSuccess: (_response, orderId) => {
      void queryClient.invalidateQueries({ queryKey: ['orders-infinite'] });
      void queryClient.invalidateQueries({ queryKey: ['order-detail', orderId] });
    },
  });
}

export function useDeliveryFeeEstimate(params: DeliveryFeeEstimateParams | null) {
  return useQuery<DeliveryFeeEstimateResponse | null, Error>({
    queryKey: ['delivery-fee-estimate', params?.branchId, params?.lat, params?.lng],
    queryFn: () => getDeliveryFeeEstimate(params!),
    enabled: !!params,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });
}

export function useCheckoutEstimate(params: CheckoutEstimateParams | null) {
  return useQuery<CheckoutEstimateResponse | null, Error>({
    queryKey: [
      'checkout-estimate',
      params?.branchId,
      params?.fulfillmentType,
      params?.items?.length,
      params?.shippingAddress?.coordinates?.lat,
      params?.shippingAddress?.coordinates?.lng,
    ],
    queryFn: () => getCheckoutEstimate(params!),
    enabled: !!params && !!params.branchId && !!params.items?.length,
    staleTime: 1000 * 30,
    retry: false,
  });
}
