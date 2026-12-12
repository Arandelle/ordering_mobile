import { Heart, Globe, Search, X } from 'lucide-react-native';
import { useCategories } from '@/hooks/useCategories';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Category } from '@/types/categories.type';

type CategoriesProps = {
  activeCategory: string | null;
  onCategoryPress: (name: string | null) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
};

const FAVOURITES_PILL_KEY = '__favourites__';
const ONLINE_EXCLUSIVE_PILL_KEY = '__online_exclusive__';

type PillItem = {
  _id: string;
  name: string;
  isFavPill?: boolean;
  isOnlineExclusivePill?: boolean;
};

const Categories = ({
  activeCategory,
  onCategoryPress,
  searchQuery = '',
  onSearchChange,
}: CategoriesProps) => {
  const { data: categories = [], isLoading, isError, refetch } = useCategories();
  const [searchOpen, setSearchOpen] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const isFavouritesActive = activeCategory === FAVOURITES_PILL_KEY;
  const isOnlineExclusiveActive = activeCategory === ONLINE_EXCLUSIVE_PILL_KEY;

  const pills: PillItem[] = [
    { _id: '__all__', name: 'All' },
    { _id: FAVOURITES_PILL_KEY, name: 'Favourites', isFavPill: true },
    {
      _id: ONLINE_EXCLUSIVE_PILL_KEY,
      name: 'Online Exclusive',
      isOnlineExclusivePill: true,
    },
    ...categories.map((c: Category) => ({ _id: c._id, name: c.name })),
  ];

  // Auto-scroll active pill into view
  useEffect(() => {
    if (!flatListRef.current || !activeCategory) return;
    const idx = pills.findIndex((p) =>
      p.isFavPill
        ? activeCategory === FAVOURITES_PILL_KEY
        : p.isOnlineExclusivePill
          ? activeCategory === ONLINE_EXCLUSIVE_PILL_KEY
          : p.name === activeCategory || (p._id === '__all__' && !activeCategory)
    );
    if (idx >= 0) {
      flatListRef.current.scrollToIndex({ index: idx, animated: true });
    }
  }, [activeCategory]);

  const handleSearchToggle = () => {
    if (searchOpen) {
      setSearchOpen(false);
      onSearchChange?.('');
    } else {
      setSearchOpen(true);
    }
  };

  const getPillStyle = (isActive: boolean) => ({
    container: isActive
      ? 'bg-brand-500'
      : 'bg-white border border-gray-200',
    text: isActive ? 'text-white' : 'text-gray-600',
  });

  const renderPill = useCallback(
    ({ item }: { item: PillItem }) => {
      const isActive = item.isFavPill
        ? isFavouritesActive
        : item.isOnlineExclusivePill
          ? isOnlineExclusiveActive
          : item._id === '__all__'
            ? !activeCategory
            : activeCategory === item.name;

      const style = getPillStyle(isActive);

      const handlePress = () => {
        if (item._id === '__all__') {
          onCategoryPress(null);
        } else if (item.isFavPill) {
          onCategoryPress(FAVOURITES_PILL_KEY);
        } else if (item.isOnlineExclusivePill) {
          onCategoryPress(ONLINE_EXCLUSIVE_PILL_KEY);
        } else {
          onCategoryPress(isActive ? null : item.name);
        }
      };

      return (
        <TouchableOpacity
          onPress={handlePress}
          activeOpacity={0.75}
          className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 ${style.container}`}>
          {item.isFavPill && (
            <Heart
              size={13}
              color={isActive ? '#fff' : '#ef4501'}
              fill={isActive ? '#fff' : 'transparent'}
            />
          )}
          {item.isOnlineExclusivePill && (
            <Globe size={13} color={isActive ? '#fff' : '#6b7280'} />
          )}
          <Text className={`text-[13px] font-semibold ${style.text}`}>
            {item.name}
          </Text>
        </TouchableOpacity>
      );
    },
    [activeCategory, isFavouritesActive, isOnlineExclusiveActive, onCategoryPress]
  );

  if (isError && !isLoading) {
    return (
      <View className="items-center py-8">
        <Text className="mb-3 text-sm text-gray-400">
          Failed to load categories
        </Text>
        <TouchableOpacity
          onPress={() => refetch()}
          className="rounded-full bg-brand-500 px-5 py-2">
          <Text className="text-xs font-semibold text-white">Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="border-b border-gray-200 bg-[#f9f5f2]/95 py-3">
      <View className="px-4">
        {/* Search bar */}
        {searchOpen ? (
          <View className="mb-3 flex-row items-center gap-2">
            <View className="flex-1 flex-row items-center rounded-lg border border-gray-200 bg-white px-3 py-2.5">
              <Search size={15} color="#9ca3af" />
              <TextInput
                value={searchQuery}
                onChangeText={onSearchChange}
                placeholder="Search the menu..."
                placeholderTextColor="#9ca3af"
                autoFocus
                className="ml-2 flex-1 text-sm text-gray-900"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => onSearchChange?.('')}>
                  <X size={14} color="#9ca3af" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity onPress={handleSearchToggle}>
              <Text className="text-sm text-gray-500">Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            onPress={handleSearchToggle}
            className="mb-3 flex-row items-center gap-2.5 rounded-lg border border-gray-200 bg-white px-4 py-2.5">
            <Search size={15} color="#9ca3af" />
            <Text className="text-sm text-gray-400">Search the menu...</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Category pills */}
      {isLoading ? (
        <View className="flex-row gap-2 px-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <View key={i} className="h-9 w-20 rounded-full bg-gray-200" />
          ))}
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          data={pills}
          keyExtractor={(item) => item._id}
          renderItem={renderPill}
          onScrollToIndexFailed={() => {}}
        />
      )}
    </View>
  );
};

export default Categories;
