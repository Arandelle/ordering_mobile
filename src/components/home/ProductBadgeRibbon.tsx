import { Text, View } from 'react-native';
import type { ProductBadge } from '@/helper/getProductBadges';

export function ProductBadgeRibbon({ badge }: { badge: ProductBadge }) {
  return (
    <View
      style={{ backgroundColor: badge.bg }}
      className="self-start rounded-r-md px-2.5 py-1">
      <Text className="text-[10px] font-bold text-white">{badge.label}</Text>
    </View>
  );
}
