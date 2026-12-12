import React from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { usePopularProducts } from '@/hooks/usePopularProducts';
import { DynamicImage } from '@/components/ui/DynamicImage';
import type { Product } from '@/types/products.type';

const REC_CARD_WIDTH = 140;

const RecCard = ({ product }: { product: Product }) => {
  const router = useRouter();

  return (
    <TouchableOpacity
      onPress={() => router.push(`pages/product/${product._id}`)}
      activeOpacity={0.85}
      style={{ width: REC_CARD_WIDTH }}
      className="shrink-0">
      <View className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <DynamicImage
          src={product.image?.url}
          variant="product"
          alt={product.name}
          containerStyle={{ width: REC_CARD_WIDTH, height: REC_CARD_WIDTH }}
        />
      </View>
      <Text
        numberOfLines={1}
        className="mt-2 text-xs font-bold text-gray-900">
        {product.name}
      </Text>
      <Text className="text-[11px] text-gray-400">₱{product.price}</Text>
    </TouchableOpacity>
  );
};

const RecommendationsStrip = () => {
  const { data, isLoading } = usePopularProducts();
  const products = data?.data ?? [];

  if (!isLoading && products.length === 0) return null;

  return (
    <View className="mb-4 pt-6">
      {/* Header */}
      <View className="mb-3 px-4">
        <Text
          className="mb-1 text-[10px] font-bold uppercase tracking-[3px]"
          style={{ color: '#ef4501' }}>
          Handpicked for you
        </Text>
        <Text className="text-2xl font-black text-gray-900">
          Recommendations
        </Text>
      </View>

      {/* Horizontal scroll */}
      {isLoading ? (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
          data={Array.from({ length: 5 })}
          keyExtractor={(_, i) => String(i)}
          renderItem={() => (
            <View style={{ width: REC_CARD_WIDTH }} className="shrink-0">
              <View
                className="rounded-lg bg-gray-200"
                style={{ width: REC_CARD_WIDTH, height: REC_CARD_WIDTH }}
              />
              <View className="mt-2 h-3 w-3/4 rounded bg-gray-200" />
              <View className="mt-1 h-3 w-1/2 rounded bg-gray-200" />
            </View>
          )}
        />
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
          data={products}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <RecCard product={item} />}
        />
      )}
    </View>
  );
};

export default RecommendationsStrip;
