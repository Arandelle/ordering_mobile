export interface ItemReviewInput {
  productId: string;
  name: string;
  image?: string | null;
  rating?: number | null;
  comment?: string | null;
}

export interface ItemReviewEditInput {
  productId: string;
  rating?: number | null;
  comment?: string | null;
}

export interface ReviewBody {
  rating: number;
  comment?: string;
  isAnonymous?: boolean;
  itemReviews?: ItemReviewInput[];
}

export interface SubmitReviewPayload {
  rating: number;
  comment?: string;
  isAnonymous?: boolean;
  itemReviews?: ItemReviewInput[];
}

export interface SubmitReviewResponse {
  message: string;
  reviewId: string;
}

export interface EditReviewPayload {
  rating?: number;
  comment?: string | null;
  isAnonymous?: boolean;
  itemReviews?: ItemReviewEditInput[];
}

export interface EditReviewResponse {
  message: string;
  reviewId: string;
}

export interface ItemReviewListItem {
  productId: string | null;
  name: string;
  image: string | null;
  rating: number | null;
  comment: string | null;
}

export interface OrderReviewResponse {
  _id: string;
  orderId: string;
  customerId: string | null;
  rating: number;
  comment: string | null;
  isAnonymous: boolean;
  itemReviews: ItemReviewListItem[];
  createdAt: string;
  updatedAt: string;
}
