import { Heart } from 'lucide-react-native';
import React, { useRef } from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BranchProduct } from '@/hooks/useProducts';
import { STOCK_STATUSES } from '@/types/inventories.type';
import { StockBadge } from './StockBadge';
import { StoreClosedOverlay } from './StoreClosedOverLay';
import { getProductBadges } from '@/helper/getProductBadges';
import { ProductBadgeRibbon } from './ProductBadgeRibbon';
import { DynamicImage } from '@/components/ui/DynamicImage';

interface ProductCardV2Props {
  item: BranchProduct;
  hasBranch: boolean;
  isStoreClosed: boolean;
  storeClosedMessage: string;
  isFavourited: boolean;
  onToggleFavourite: (productId: string) => void;
  /** Full-width feature card spanning both columns */
  isFeature?: boolean;
  /** Card width for standard 2-col layout */
  cardWidth: number;
  christmasEnabled?: boolean;
}

const ProductCardV2 = React.memo(
  ({
    item,
    hasBranch,
    isStoreClosed,
    storeClosedMessage,
    isFavourited,
    onToggleFavourite,
    isFeature,
    cardWidth,
    christmasEnabled,
  }: ProductCardV2Props) => {
    const router = useRouter();
    const scale = useRef(new Animated.Value(1)).current;

    const quantity = hasBranch ? (item.quantity ?? 0) : null;
    const status = hasBranch ? (item.status ?? '') : '';
    const isOutOfStock =
      hasBranch &&
      (status === STOCK_STATUSES.OUT_OF_STOCK || (quantity ?? 0) <= 0);
    const isComingSoon = item.isComingSoon === true;
    const isUnavailable = isOutOfStock || isComingSoon || isStoreClosed;

    const activeDiscount = item.activeProductDiscount;
    const hasDiscount =
      Boolean(activeDiscount) && activeDiscount!.discountAmount > 0;
    const displayPrice = hasDiscount
      ? activeDiscount!.discountedPrice
      : item.price;

    const handleLike = () => {
      onToggleFavourite(item._id);
      Animated.sequence([
        Animated.spring(scale, {
          toValue: 1.4,
          useNativeDriver: true,
          speed: 50,
        }),
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 30,
        }),
      ]).start();
    };

    const handlePress = () => {
      router.push(`pages/product/${item._id}`);
    };

    // ── Feature card (full width) ────────────────────────────────────────
    if (isFeature) {
      const imageHeight = cardWidth * 0.55;

      return (
        <TouchableOpacity
          activeOpacity={isUnavailable ? 1 : 0.92}
          onPress={!isUnavailable ? handlePress : undefined}
          className="overflow-hidden rounded-lg border border-gray-200 bg-white"
          style={{ width: cardWidth, opacity: isUnavailable ? 0.6 : 1 }}>
          {/* Wide image */}
          <View style={{ height: imageHeight, backgroundColor: '#f5f0ed' }}>
            <DynamicImage
              src={item.image?.url}
              variant="product"
              alt={item.name}
              containerStyle={{ width: cardWidth, height: imageHeight }}
            />

            {/* Christmas ornament */}
            {christmasEnabled && !isUnavailable && (
              <>
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: 16,
                    width: 2,
                    height: 18,
                    backgroundColor: 'rgba(45,106,46,0.5)',
                    zIndex: 10,
                  }}
                />
                <View
                  style={{
                    position: 'absolute',
                    top: 14,
                    right: 10,
                    zIndex: 10,
                  }}>
                  <View
                    style={{
                      width: 6,
                      height: 5,
                      backgroundColor: '#D4A843',
                      borderTopLeftRadius: 2,
                      borderTopRightRadius: 2,
                      alignSelf: 'center',
                      marginBottom: -1,
                    }}
                  />
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 9,
                      backgroundColor: '#C41E3A',
                    }}>
                    <View
                      style={{
                        position: 'absolute',
                        top: 3,
                        left: 4,
                        width: 5,
                        height: 4,
                        borderRadius: 3,
                        backgroundColor: 'rgba(255,255,255,0.35)',
                      }}
                    />
                  </View>
                </View>
              </>
            )}

            {/* Badges */}
            {(() => {
              const badges = getProductBadges({
                isPopular: item.isPopular,
                isComingSoon: item.isComingSoon === true,
                isOnlineExclusive: item.isOnlineExclusive === true,
                goLiveDate: item.goLiveDate,
                createdAt: item.createdAt,
              });
              if (badges.length === 0) return null;
              return (
                <View className="absolute left-0 top-2 z-20 gap-1">
                  {badges.map((badge) => (
                    <ProductBadgeRibbon key={badge.label} badge={badge} />
                  ))}
                </View>
              );
            })()}

            {/* Discount badge */}
            {hasDiscount && activeDiscount && (
              <View
                className="absolute left-2 top-2 z-10 rounded-sm px-2 py-0.5"
                style={{ backgroundColor: '#ef4501' }}>
                <Text className="text-[10px] font-bold text-white">
                  {activeDiscount.discountType === 'percentage'
                    ? `-${activeDiscount.discountValue}%`
                    : `-₱${activeDiscount.discountAmount}`}
                </Text>
              </View>
            )}

            {/* Stock / store overlays */}
            {hasBranch && <StockBadge status={status} quantity={quantity} />}
            {isStoreClosed && <StoreClosedOverlay message={storeClosedMessage} />}

            {/* Unavailable overlay */}
            {isUnavailable && !isStoreClosed && (
              <View className="absolute inset-0 z-10 items-center justify-center bg-black/20">
                <View className="rounded-sm bg-white/90 px-3 py-1">
                  <Text className="text-xs font-semibold text-gray-900">
                    {isComingSoon ? 'Coming Soon' : 'Sold Out'}
                  </Text>
                </View>
              </View>
            )}

            {/* Heart */}
            {!isUnavailable && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  handleLike();
                }}
                activeOpacity={0.8}
                className="absolute right-3 top-3 z-30 h-8 w-8 items-center justify-center rounded-full bg-white/85">
                <Animated.View style={{ transform: [{ scale }] }}>
                  <Heart
                    size={15}
                    color={isFavourited ? '#e13e00' : '#9ca3af'}
                    fill={isFavourited ? '#e13e00' : 'transparent'}
                  />
                </Animated.View>
              </TouchableOpacity>
            )}
          </View>

          {/* Content */}
          <View className="px-4 pb-4 pt-3">
            <Text
              numberOfLines={2}
              className="text-xl font-black leading-tight text-gray-900">
              {item.name}
            </Text>
            {item.description && (
              <Text
                numberOfLines={2}
                className="mt-1 text-sm text-gray-500">
                {item.description}
              </Text>
            )}
            <View className="mt-3 flex-row items-center justify-between">
              <View className="flex-row items-baseline gap-2">
                <Text className="text-lg font-bold text-gray-900">
                  ₱{displayPrice}
                </Text>
                {hasDiscount && item.price != null && (
                  <Text className="text-xs text-gray-400 line-through">
                    ₱{item.price}
                  </Text>
                )}
              </View>
              {!isUnavailable && (
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    handlePress();
                  }}
                  activeOpacity={0.8}
                  className="h-9 w-9 items-center justify-center rounded-full bg-gray-900">
                  <Text className="text-lg font-bold text-white">+</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </TouchableOpacity>
      );
    }

    // ── Standard card ────────────────────────────────────────────────────
    return (
      <TouchableOpacity
        activeOpacity={isUnavailable ? 1 : 0.92}
        onPress={!isUnavailable ? handlePress : undefined}
        className="overflow-hidden rounded-lg border border-gray-200 bg-white"
        style={{ width: cardWidth, opacity: isUnavailable ? 0.6 : 1 }}>
        {/* Square image */}
        <View style={{ height: cardWidth, backgroundColor: '#f5f0ed' }}>
          <DynamicImage
            src={item.image?.url}
            variant="product"
            alt={item.name}
            containerStyle={{ width: cardWidth, height: cardWidth }}
          />

          {/* Christmas ornament */}
          {christmasEnabled && !isUnavailable && (
            <>
              <View
                style={{
                  position: 'absolute',
                  top: -2,
                  right: 16,
                  width: 2,
                  height: 18,
                  backgroundColor: 'rgba(45,106,46,0.5)',
                  zIndex: 10,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: 14,
                  right: 10,
                  zIndex: 10,
                }}>
                <View
                  style={{
                    width: 6,
                    height: 5,
                    backgroundColor: '#D4A843',
                    borderTopLeftRadius: 2,
                    borderTopRightRadius: 2,
                    alignSelf: 'center',
                    marginBottom: -1,
                  }}
                />
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: '#D4A843',
                  }}>
                  <View
                    style={{
                      position: 'absolute',
                      top: 3,
                      left: 4,
                      width: 5,
                      height: 4,
                      borderRadius: 3,
                      backgroundColor: 'rgba(255,255,255,0.35)',
                    }}
                  />
                </View>
              </View>
            </>
          )}

          {/* Badges */}
          {(() => {
            const badges = getProductBadges({
              isPopular: item.isPopular,
              isComingSoon: item.isComingSoon === true,
              isOnlineExclusive: item.isOnlineExclusive === true,
              goLiveDate: item.goLiveDate,
              createdAt: item.createdAt,
            });
            if (badges.length === 0) return null;
            return (
              <View className="absolute left-0 top-2 z-20 gap-1">
                {badges.map((badge) => (
                  <ProductBadgeRibbon key={badge.label} badge={badge} />
                ))}
              </View>
            );
          })()}

          {/* Discount badge */}
          {hasDiscount && activeDiscount && (
            <View
              className="absolute left-2 top-2 z-10 rounded-sm px-1.5 py-0.5"
              style={{ backgroundColor: '#ef4501' }}>
              <Text className="text-[10px] font-bold text-white">
                {activeDiscount.discountType === 'percentage'
                  ? `-${activeDiscount.discountValue}%`
                  : `-₱${activeDiscount.discountAmount}`}
              </Text>
            </View>
          )}

          {/* Stock / store overlays */}
          {hasBranch && <StockBadge status={status} quantity={quantity} />}
          {isStoreClosed && <StoreClosedOverlay message={storeClosedMessage} />}

          {/* Unavailable overlay */}
          {isUnavailable && !isStoreClosed && (
            <View className="absolute inset-0 z-10 items-center justify-center bg-black/15">
              <View className="rounded-sm bg-white/90 px-3 py-1">
                <Text className="text-[11px] font-semibold text-gray-900">
                  {isComingSoon ? 'Coming Soon' : 'Sold Out'}
                </Text>
              </View>
            </View>
          )}

          {/* Heart */}
          {!isUnavailable && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                handleLike();
              }}
              activeOpacity={0.8}
              className="absolute right-2 top-2 z-30 h-7 w-7 items-center justify-center rounded-full bg-white/85">
              <Animated.View style={{ transform: [{ scale }] }}>
                <Heart
                  size={14}
                  color={isFavourited ? '#e13e00' : '#9ca3af'}
                  fill={isFavourited ? '#e13e00' : 'transparent'}
                />
              </Animated.View>
            </TouchableOpacity>
          )}
        </View>

        {/* Content */}
        <View className="px-3 pb-3 pt-2.5">
          <Text
            numberOfLines={1}
            className="text-sm font-bold leading-snug text-gray-900">
            {item.name}
          </Text>
          {item.description && (
            <Text
              numberOfLines={2}
              className="mt-0.5 text-[11px] text-gray-400">
              {item.description}
            </Text>
          )}
          <View className="mt-auto flex-row items-end justify-between pt-1.5">
            <View className="min-w-0 flex-1">
              <Text className="text-[13px] font-bold text-gray-900">
                ₱{displayPrice}
              </Text>
              {hasDiscount && item.price != null && (
                <Text className="text-[11px] text-gray-400 line-through">
                  ₱{item.price}
                </Text>
              )}
            </View>
            {!isUnavailable && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  handlePress();
                }}
                activeOpacity={0.8}
                className="h-8 w-8 items-center justify-center rounded-full bg-gray-900">
                <Text className="text-base font-bold text-white">+</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  }
);

export default ProductCardV2;
