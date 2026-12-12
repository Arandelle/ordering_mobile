import React from 'react';
import { Text, View } from 'react-native';

interface CategoryOpenerProps {
  name: string;
  index: number;
  isFeatured?: boolean;
}

const CategoryOpener = ({ name, index, isFeatured }: CategoryOpenerProps) => {
  const number = String(index + 1).padStart(2, '0');

  if (isFeatured) {
    return (
      <View className="mb-4 px-4 pt-4">
        <Text
          className="mb-2 text-[11px] font-bold uppercase tracking-[3px]"
          style={{ color: '#ef4501' }}>
          No. {number} — Featured
        </Text>
        <Text className="text-3xl font-black leading-tight text-gray-900">
          {name}
        </Text>
        <View className="mt-3 h-px w-full bg-gray-200" />
      </View>
    );
  }

  return (
    <View className="mb-4 mt-8 px-4">
      <View className="mb-2 flex-row items-baseline gap-3">
        <Text className="text-[11px] font-bold uppercase tracking-[2px] text-gray-400">
          No. {number}
        </Text>
        <Text className="text-2xl font-black leading-tight text-gray-900">
          {name}
        </Text>
      </View>
      <View className="h-px w-full bg-gray-200" />
    </View>
  );
};

export default CategoryOpener;
