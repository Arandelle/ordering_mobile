import { useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useOrder, useSubmitReview, useGetOrderReview, useEditReview } from '@/hooks/useOrders';
import { ItemReviewInput, ItemReviewEditInput } from '@/types/review.type';
import { DynamicImage, Icon, Input } from '@/components/ui';

const BRAND = '#e13e00';

type ItemReviewState = Record<string, { rating: number | null; comment: string }>;

function getErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string') return message;
  }

  return 'Unable to submit review. Please try again.';
}

function RatingStars({
  value,
  onChange,
  size = 30,
}: {
  value: number;
  onChange: (rating: number) => void;
  size?: number;
}) {
  return (
    <View className="flex-row gap-1">
      {[1, 2, 3, 4, 5].map((rating) => {
        const isSelected = rating <= value;

        return (
          <TouchableOpacity
            key={rating}
            className="h-10 w-10 items-center justify-center"
            activeOpacity={0.8}
            onPress={() => onChange(rating)}>
            <Icon
              name="Star"
              size={size}
              color={isSelected ? BRAND : '#d1d5db'}
              fill={isSelected ? BRAND : 'transparent'}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function OrderReview() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const orderId = Array.isArray(id) ? id[0] : id;
  const { data: order, isLoading: orderLoading } = useOrder(orderId);
  const submitReview = useSubmitReview(orderId);
  const editReview = useEditReview();

  const isEditMode = !!order?.isReviewed;

  const { data: existingReview, isLoading: reviewLoading } = useGetOrderReview(
    orderId,
    isEditMode,
  );

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [itemRatings, setItemRatings] = useState<ItemReviewState>({});
  const [initialized, setInitialized] = useState(false);

  // Pre-fill from existing review when in edit mode
  if (isEditMode && existingReview && !initialized) {
    setRating(existingReview.rating);
    setComment(existingReview.comment ?? '');
    setIsAnonymous(existingReview.isAnonymous);

    const initial: ItemReviewState = {};
    for (const ir of existingReview.itemReviews) {
      if (ir.productId) {
        initial[ir.productId] = {
          rating: ir.rating ?? null,
          comment: ir.comment ?? '',
        };
      }
    }
    // Ensure every order item has an entry
    if (order) {
      for (const item of order.items) {
        if (!initial[item.productId]) {
          initial[item.productId] = { rating: null, comment: '' };
        }
      }
    }
    setItemRatings(initial);
    setInitialized(true);
  }

  const referenceNumber = order?.paymentInfo.referenceNumber ?? order?._id ?? '';
  const isProcessing = submitReview.isPending || editReview.isPending;

  const handleItemRatingChange = (productId: string, nextRating: number) => {
    setItemRatings((current) => ({
      ...current,
      [productId]: {
        rating: nextRating,
        comment: current[productId]?.comment ?? '',
      },
    }));
  };

  const handleItemCommentChange = (productId: string, nextComment: string) => {
    setItemRatings((current) => ({
      ...current,
      [productId]: {
        rating: current[productId]?.rating ?? null,
        comment: nextComment,
      },
    }));
  };

  const handleSubmit = async () => {
    if (!orderId || !order) return;

    if (rating < 1) {
      Alert.alert('Rating required', 'Please rate your overall experience.');
      return;
    }

    if (isEditMode && existingReview) {
      const itemReviews: ItemReviewEditInput[] = order.items
        .map((item) => {
          const ir = itemRatings[item.productId];
          return {
            productId: item.productId,
            rating: ir?.rating ?? null,
            comment: ir?.comment?.trim() || null,
          };
        })
        .filter((ir) => ir.rating !== null || ir.comment !== null);

      try {
        await editReview.mutateAsync({
          reviewId: existingReview._id,
          payload: {
            rating,
            comment: comment.trim() || null,
            isAnonymous,
            itemReviews,
          },
          orderId,
        });

        Alert.alert('Review updated', 'Your review has been updated successfully.', [
          {
            text: 'Done',
            onPress: () => router.back(),
          },
        ]);
      } catch (error) {
        Alert.alert('Update failed', getErrorMessage(error));
      }
    } else {
      const itemReviews: ItemReviewInput[] = order.items
        .map((item) => {
          const itemReview = itemRatings[item.productId];
          return {
            productId: item.productId,
            name: item.name,
            image: item.image ?? null,
            rating: itemReview?.rating ?? null,
            comment: itemReview?.comment?.trim() || null,
          };
        })
        .filter((itemReview) => itemReview.rating !== null || itemReview.comment);

      try {
        await submitReview.mutateAsync({
          rating,
          comment: comment.trim() || undefined,
          isAnonymous,
          itemReviews,
        });

        Alert.alert('Review submitted', 'Thank you for sharing your feedback.', [
          {
            text: 'Done',
            onPress: () => router.replace(`pages/orders/${orderId}`),
          },
        ]);
      } catch (error) {
        Alert.alert('Review failed', getErrorMessage(error));
      }
    }
  };

  const isLoading = orderLoading || (isEditMode && reviewLoading);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator color={BRAND} />
        <Text className="mt-2 text-sm text-gray-400">Loading please wait...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 px-6">
        <View className="rounded-full bg-brand-50 p-2">
          <Icon name="Package" size={32} color={BRAND} />
        </View>
        <Text className="text-center text-lg font-extrabold text-gray-950">Order not found</Text>
        <Text className="mt-2 text-center text-sm text-gray-500">
          Unable to load this order for review.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      contentContainerClassName="px-5 pb-8 pt-6"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View className="mb-5">
        <Text className="text-2xl font-extrabold text-gray-950">
          {isEditMode ? 'Edit Your Review' : 'Rate your experience'}
        </Text>
        <Text className="mt-1 text-sm text-gray-500">{referenceNumber}</Text>
        {isEditMode && existingReview && (
          <Text className="mt-1 text-xs text-gray-400">
            Originally reviewed on{' '}
            {new Date(existingReview.createdAt).toLocaleDateString()}
          </Text>
        )}
      </View>

      <View className="mb-4 rounded-md border border-gray-100 bg-white p-4">
        <Text className="text-[15px] font-bold text-gray-950">Overall experience</Text>
        <View className="my-3">
          <RatingStars value={rating} onChange={setRating} />
        </View>

        <Input
          placeholder="Tell us what happened (e.g., Rider was nice OR delivery was delayed)..."
          value={comment}
          onChangeText={setComment}
          multiline
          maxLength={500}
          className="h-40 items-start"
        />

        {/* Anonymous toggle */}
        <TouchableOpacity
          className="mt-3 flex-row items-center gap-2"
          activeOpacity={0.7}
          onPress={() => setIsAnonymous((prev) => !prev)}>
          <View
            className={`h-5 w-5 items-center justify-center rounded border ${
              isAnonymous ? 'border-[#e13e00] bg-[#e13e00]' : 'border-gray-300 bg-white'
            }`}>
            {isAnonymous && <Icon name="checkmark" size={12} color="#fff" iconSet="ionicons" />}
          </View>
          <Text className="text-sm text-gray-700">Post anonymously</Text>
        </TouchableOpacity>
        {isAnonymous && (
          <Text className="ml-7 mt-0.5 text-xs text-gray-400">
            Your name will be hidden from other customers
          </Text>
        )}
      </View>

      <View className="mb-4 rounded-md border border-gray-100 bg-white p-4">
        <Text className="text-[15px] font-bold text-gray-950">Rate individual items</Text>

        <View className="mt-4 gap-4">
          {order.items.map((item, index) => {
            const itemReview = itemRatings[item.productId];
            const itemRating = itemReview?.rating ?? 0;
            const isLastItem = index === order.items.length - 1;

            return (
              <View
                key={item.productId}
                className={`${isLastItem ? '' : 'border-b border-gray-100'} pb-4`}>
                <View className="flex-row gap-3">
                  <View className="h-16 w-16 overflow-hidden rounded-md bg-gray-100">
                    <DynamicImage
                      src={item.image ?? undefined}
                      variant="product"
                      alt={item.name}
                      containerClassName="h-full w-full rounded-md"
                    />
                  </View>

                  <View className="flex-1">
                    <Text className="text-sm font-extrabold text-gray-950" numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text className="mt-1 text-xs text-gray-500">Qty {item.quantity}</Text>
                  </View>
                </View>
                <View className="my-3">
                  <RatingStars
                    value={itemRating}
                    onChange={(nextRating) => handleItemRatingChange(item.productId, nextRating)}
                    size={24}
                  />
                </View>

                {itemRating > 0 && (
                  <Input
                    placeholder="How was the item? (e.g., Pecho was juicy OR Leche flan was too watery)..."
                    value={itemReview?.comment ?? ''}
                    onChangeText={(nextComment) =>
                      handleItemCommentChange(item.productId, nextComment)
                    }
                    multiline
                    maxLength={500}
                    className="h-40 items-start"
                  />
                )}
              </View>
            );
          })}
        </View>
      </View>

      <TouchableOpacity
        className={`min-h-12 items-center justify-center rounded-md bg-[#e13e00] ${
          isProcessing || rating < 1 ? 'opacity-[0.65]' : ''
        }`}
        activeOpacity={0.85}
        disabled={isProcessing || rating < 1}
        onPress={handleSubmit}>
        <Text className="text-[15px] font-bold text-white">
          {isProcessing
            ? isEditMode
              ? 'Updating...'
              : 'Submitting...'
            : isEditMode
              ? 'Update Review'
              : 'Submit Review'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
