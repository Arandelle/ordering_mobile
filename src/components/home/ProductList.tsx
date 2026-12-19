import { Heart, Globe } from 'lucide-react-native';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  LayoutChangeEvent,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Product } from '@/types/products.type';
import HeroBanner from './HeroBanner';
import RecommendationsStrip from './RecommendationsStrip';
import Categories from './Categories';
import { BranchSelector } from './BranchSelector';
import { BranchProduct } from '@/hooks/useProducts';
import CategoryOpener from './CategoryOpener';
import ProductCardV2 from './ProductCardV2';
import PromoPopup from './PromoPopup';
import type { Category } from '@/types/categories.type';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import ChristmasLights from './ChristmasLights';
import ChristmasSnow from './ChristmasSnow';
import GrillLineBackground from '@/components/ui/GrillLineBackground';

// ─── Types ────────────────────────────────────────────────────────────────────

type ProductListProps = {
  products: (Product | BranchProduct)[];
  hasNextPage: boolean | undefined;
  isFetchingNextPage: boolean;
  isLoading: boolean;
  isError: boolean;
  hasBranch: boolean;
  refetch: () => void;
  onEndReached: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  activeCategory: string | null;
  setActiveCategory: (name: string | null) => void;
  isStoreClosed: boolean;
  storeClosedMessage: string;
  showFavourites?: boolean;
  favouriteIds?: string[];
  onToggleFavourite?: (productId: string) => void;
  isFavouritedFn?: (productId: string) => boolean;
  isLoggedIn?: boolean;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL_PADDING = 16;
const COLUMN_GAP = 10;
const CARD_WIDTH = (SCREEN_WIDTH - HORIZONTAL_PADDING * 2 - COLUMN_GAP) / 2;
const FULL_WIDTH = SCREEN_WIDTH - HORIZONTAL_PADDING * 2;

// ─── Grouped products for "All" view ─────────────────────────────────────────

type ProductGroup = {
  name: string;
  products: BranchProduct[];
};

type ListItem =
  | { type: 'opener'; name: string; index: number; isFeatured: boolean }
  | { type: 'feature'; product: BranchProduct }
  | { type: 'row'; left: BranchProduct; right?: BranchProduct };

type UnifiedItem = ListItem | BranchProduct;

// ─── Product List ─────────────────────────────────────────────────────────────

const ProductList = ({
  products,
  hasNextPage,
  isFetchingNextPage,
  isLoading,
  isError,
  hasBranch,
  isStoreClosed,
  storeClosedMessage,
  refetch,
  onEndReached,
  onRefresh,
  refreshing,
  activeCategory,
  setActiveCategory,
  showFavourites,
  favouriteIds = [],
  onToggleFavourite,
  isFavouritedFn,
  isLoggedIn = false,
  searchQuery = '',
  onSearchChange,
}: ProductListProps) => {
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList<UnifiedItem>>(null);

  const { data: settings } = useSettings();
  const christmasEnabled = settings?.christmasThemeEnabled ?? false;

  const { data: categoriesData = [] } = useCategories();
  const visibleCategories = categoriesData as Category[];

  const isAllView = !activeCategory && !showFavourites;
  const isSearchActive = searchQuery.length > 0;

  // Group products by category when in "All" view
  const groupedProducts = useMemo<ProductGroup[] | null>(() => {
    if (!isAllView || isSearchActive) return null;

    const catNames = visibleCategories.map((c) => c.name);
    const groups: ProductGroup[] = [];
    const uncategorized: BranchProduct[] = [];

    for (const product of products as BranchProduct[]) {
      const cat = product.category;
      const catName = typeof cat === 'string' ? undefined : cat?.name;
      if (catName && catNames.includes(catName)) {
        let group = groups.find((g) => g.name === catName);
        if (!group) {
          group = { name: catName, products: [] };
          groups.push(group);
        }
        group.products.push(product);
      } else {
        uncategorized.push(product);
      }
    }

    // Sort groups by category position order
    groups.sort((a, b) => {
      const aIdx = catNames.indexOf(a.name);
      const bIdx = catNames.indexOf(b.name);
      return aIdx - bIdx;
    });

    if (uncategorized.length > 0) {
      groups.push({ name: 'Other', products: uncategorized });
    }

    return groups;
  }, [products, visibleCategories, isAllView, isSearchActive]);

  const scrollToCategories = useCallback(() => {
    // Scroll past hero + recommendations to the category bar area
    flatListRef.current?.scrollToOffset({ offset: 400, animated: true });
  }, []);

  // ── Render helpers ──────────────────────────────────────────────────────

  const renderProductCard = useCallback(
    (item: BranchProduct, isFeature = false) => (
      <ProductCardV2
        item={item}
        hasBranch={hasBranch}
        isStoreClosed={isStoreClosed}
        storeClosedMessage={storeClosedMessage}
        isFavourited={
          isFavouritedFn
            ? isFavouritedFn(item._id)
            : favouriteIds.includes(item._id)
        }
        onToggleFavourite={onToggleFavourite ?? (() => {})}
        isFeature={isFeature}
        cardWidth={isFeature ? FULL_WIDTH : CARD_WIDTH}
        christmasEnabled={christmasEnabled}
      />
    ),
    [
      hasBranch,
      isStoreClosed,
      storeClosedMessage,
      favouriteIds,
      isFavouritedFn,
      onToggleFavourite,
      christmasEnabled,
    ]
  );

  // ── Build flat list data for grouped view ─────────────────────────────

  const listData = useMemo<ListItem[]>(() => {
    if (!groupedProducts) return [];

    const items: ListItem[] = [];
    groupedProducts.forEach((group, groupIdx) => {
      items.push({
        type: 'opener',
        name: group.name,
        index: groupIdx,
        isFeatured: groupIdx === 0,
      });

      const prods = group.products;
      // First item as feature if group has 3+ products
      if (prods.length >= 3) {
        items.push({ type: 'feature', product: prods[0] });
        // Remaining in pairs
        for (let i = 1; i < prods.length; i += 2) {
          items.push({
            type: 'row',
            left: prods[i],
            right: prods[i + 1],
          });
        }
      } else {
        // All in pairs
        for (let i = 0; i < prods.length; i += 2) {
          items.push({
            type: 'row',
            left: prods[i],
            right: prods[i + 1],
          });
        }
      }
    });

    return items;
  }, [groupedProducts]);

  // ── Flat list data for non-grouped views ────────────────────────────────

  const flatProducts = useMemo(() => {
    if (groupedProducts) return [];
    return products as BranchProduct[];
  }, [products, groupedProducts]);

  // ── Key extractor ───────────────────────────────────────────────────────

  const keyExtractor = useCallback((item: any, index: number) => {
    if (item.type === 'opener') return `opener-${item.name}`;
    if (item.type === 'feature') return `feat-${item.product._id}`;
    if (item.type === 'row')
      return `row-${item.left._id}-${item.right?._id ?? index}`;
    return item._id || String(index);
  }, []);

  // ── Render item for grouped view ───────────────────────────────────────

  const renderGroupedItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === 'opener') {
        return (
          <CategoryOpener
            name={item.name}
            index={item.index}
            isFeatured={item.isFeatured}
          />
        );
      }
      if (item.type === 'feature') {
        return (
          <View className="px-4">
            {renderProductCard(item.product, true)}
          </View>
        );
      }
      // row
      return (
        <View
          className="flex-row px-4"
          style={{ gap: COLUMN_GAP }}>
          {renderProductCard(item.left)}
          {item.right ? (
            renderProductCard(item.right)
          ) : (
            <View style={{ width: CARD_WIDTH }} />
          )}
        </View>
      );
    },
    [renderProductCard]
  );

  // ── Render item for flat (non-grouped) view ────────────────────────────

  const renderFlatItem = useCallback(
    ({ item, index }: { item: BranchProduct; index: number }) => {
      // In flat view, render in pairs using numColumns approach
      // But since we need control over feature cards, we handle it here
      return renderProductCard(item);
    },
    [renderProductCard]
  );

  // ── Section header for non-grouped views ───────────────────────────────

  const sectionHeader = useMemo(() => {
    if (showFavourites) {
      return (
        <View className="mb-4 px-4 pt-4">
          <Text className="text-2xl font-black leading-tight text-gray-900">
            My Favourites
          </Text>
          <View className="mt-2 h-px w-full bg-gray-200" />
          <Text className="mt-2 text-xs text-gray-400">
            {products.length} items
          </Text>
        </View>
      );
    }

    if (activeCategory === '__online_exclusive__') {
      return (
        <View className="mb-4 px-4 pt-4">
          <View className="mb-2 flex-row items-center gap-2">
            <Globe size={20} color="#ef4501" />
            <Text className="text-2xl font-black leading-tight text-gray-900">
              Online Exclusive
            </Text>
          </View>
          <View className="h-px w-full bg-gray-200" />
          <Text className="mt-2 text-xs text-gray-400">
            {products.length} items
          </Text>
        </View>
      );
    }

    if (activeCategory && activeCategory !== '__favourites__') {
      return (
        <View className="mb-4 px-4 pt-4">
          <Text className="mb-1 text-[11px] font-bold uppercase tracking-[2px] text-gray-400">
            Category
          </Text>
          <Text className="text-2xl font-black leading-tight text-gray-900">
            {activeCategory}
          </Text>
          <View className="mt-2 h-px w-full bg-gray-200" />
        </View>
      );
    }

    if (isSearchActive) {
      return (
        <View className="mb-3 px-4 pt-2">
          <Text className="text-sm text-gray-400">
            {products.length} result{products.length !== 1 ? 's' : ''} for
            "{searchQuery}"
          </Text>
        </View>
      );
    }

    return null;
  }, [showFavourites, activeCategory, isSearchActive, searchQuery, products.length]);

  // ── Empty states ────────────────────────────────────────────────────────

  const emptyComponent = useMemo(() => {
    if (isLoading) {
      return (
        <View className="items-center py-20">
          <ActivityIndicator size="large" color="#ef4501" />
          <Text className="mt-4 text-base font-semibold text-gray-900">
            Loading menu...
          </Text>
        </View>
      );
    }

    if (isError) {
      return (
        <View className="items-center py-16">
          <Text className="mb-3 text-sm text-gray-400">
            Failed to load menu
          </Text>
          <TouchableOpacity onPress={() => refetch()}>
            <Text className="text-xs font-semibold text-brand-500">
              Try again
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (showFavourites) {
      return (
        <View className="items-center gap-3 px-8 py-16">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-orange-50">
            <Heart size={36} color="#e13e00" />
          </View>
          <Text className="text-lg font-bold text-gray-900">
            No favourites yet
          </Text>
          <Text className="text-center text-sm leading-relaxed text-gray-400">
            Tap the heart on any product to save it here.
          </Text>
          <TouchableOpacity
            onPress={() => setActiveCategory(null)}
            className="mt-2 rounded-lg bg-brand-500 px-6 py-2.5">
            <Text className="text-sm font-bold text-white">Browse Menu</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (activeCategory === '__online_exclusive__') {
      return (
        <View className="items-center gap-3 px-8 py-16">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-orange-50">
            <Globe size={36} color="#e13e00" />
          </View>
          <Text className="text-lg font-bold text-gray-900">
            No online exclusives
          </Text>
          <Text className="text-center text-sm leading-relaxed text-gray-400">
            Check back later for special online-only items.
          </Text>
        </View>
      );
    }

    if (isSearchActive) {
      return (
        <View className="items-center py-16">
          <Text className="text-lg font-bold text-gray-900">
            No products found
          </Text>
          <Text className="mt-1 text-sm text-gray-400">
            Try a different keyword.
          </Text>
        </View>
      );
    }

    return (
      <View className="items-center py-10">
        <Text className="text-gray-400">No products found.</Text>
      </View>
    );
  }, [
    isLoading,
    isError,
    showFavourites,
    activeCategory,
    isSearchActive,
    refetch,
    setActiveCategory,
  ]);

  // ── Use grouped or flat rendering ──────────────────────────────────────

  const useGroupedRendering = groupedProducts !== null && groupedProducts.length > 0;

  const unifiedKeyExtractor = useCallback(
    (item: UnifiedItem, index: number) => {
      if ('type' in item) {
        if (item.type === 'opener') return `opener-${(item as any).name}`;
        if (item.type === 'feature')
          return `feat-${(item as any).product._id}`;
        if (item.type === 'row')
          return `row-${(item as any).left._id}-${(item as any).right?._id ?? index}`;
      }
      return (item as BranchProduct)._id || String(index);
    },
    []
  );

  // Convert flat products into ListItem format when feature card is needed
  const flatAsListItems = useMemo<ListItem[]>(() => {
    if (useGroupedRendering || flatProducts.length < 3) return [];
    const items: ListItem[] = [];
    // First product as feature
    items.push({ type: 'feature', product: flatProducts[0] });
    // Remaining in pairs
    for (let i = 1; i < flatProducts.length; i += 2) {
      items.push({
        type: 'row',
        left: flatProducts[i],
        right: flatProducts[i + 1],
      });
    }
    return items;
  }, [useGroupedRendering, flatProducts]);

  const hasFlatFeature = !useGroupedRendering && flatProducts.length >= 3;

  const finalData: UnifiedItem[] = useGroupedRendering
    ? listData
    : hasFlatFeature
      ? flatAsListItems
      : flatProducts;

  const finalUseGrouped = useGroupedRendering || hasFlatFeature;

  const unifiedRenderItem = useCallback(
    ({ item, index }: { item: UnifiedItem; index: number }) => {
      if ('type' in item) {
        return renderGroupedItem({ item: item as ListItem });
      }
      return (
        <View style={{ marginBottom: 0 }}>
          {renderProductCard(item as BranchProduct)}
        </View>
      );
    },
    [renderGroupedItem, renderProductCard]
  );

  const categoriesActive = showFavourites ? '__favourites__' : activeCategory;

  // Track scroll to show sticky categories after scrolling past header
  const scrollY = useRef(new Animated.Value(0)).current;
  const [isSticky, setIsSticky] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);

  const onHeaderLayout = useCallback((e: LayoutChangeEvent) => {
    setHeaderHeight(e.nativeEvent.layout.height);
  }, []);

  const stickyThreshold = showFavourites || isSearchActive ? 0 : headerHeight;

  const handleScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: false,
        listener: (event: any) => {
          const y = event.nativeEvent.contentOffset.y;
          setIsSticky(y > stickyThreshold);
        },
      }),
    [scrollY, stickyThreshold]
  );

  return (
    <View className="flex-1 bg-[#f9f5f2]">
      <GrillLineBackground />
      {/* Christmas decorations */}
      {christmasEnabled && <ChristmasLights />}
      {christmasEnabled && <ChristmasSnow />}

      {/* Sticky category bar — appears after scrolling past header content */}
      {isSticky && (
        <View className="absolute left-0 right-0 top-0 z-20">
          <Categories
            activeCategory={categoriesActive}
            onCategoryPress={setActiveCategory}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
          />
        </View>
      )}

      <FlatList
        key={finalUseGrouped ? 'grouped' : 'flat'}
        ref={flatListRef}
        data={finalData}
        keyExtractor={unifiedKeyExtractor}
        numColumns={finalUseGrouped ? 1 : 2}
        columnWrapperStyle={
          finalUseGrouped
            ? undefined
            : { gap: COLUMN_GAP, paddingHorizontal: HORIZONTAL_PADDING }
        }
        contentContainerStyle={{
          gap: finalUseGrouped ? 8 : 10,
          paddingTop: 0,
          paddingBottom: insets.bottom + 80,
          backgroundColor: 'transparent',
        }}
        renderItem={unifiedRenderItem}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.4}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={
          <View onLayout={onHeaderLayout}>
            {!showFavourites && (
              <HeroBanner
                onOrderNow={scrollToCategories}
                christmasEnabled={christmasEnabled}
              />
            )}
            {!showFavourites && !isSearchActive && (
              <RecommendationsStrip />
            )}
            {!showFavourites && <BranchSelector className="mt-6" />}
            {/* Inline categories — hidden when sticky overlay is showing */}
            {!isSticky && (
              <Categories
                activeCategory={categoriesActive}
                onCategoryPress={setActiveCategory}
                searchQuery={searchQuery}
                onSearchChange={onSearchChange}
              />
            )}
            {sectionHeader}
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ef4501"
            colors={['#ef4501']}
          />
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator
              size="small"
              color="#ef4501"
              className="py-4"
            />
          ) : !hasNextPage && products.length > 0 ? (
            <Text className="py-4 text-center text-xs text-gray-400">
              You've seen everything!
            </Text>
          ) : undefined
        }
        ListEmptyComponent={emptyComponent}
      />

      {/* Promo popup — 1hr cooldown, admin-managed via banners */}
      {!showFavourites && !isSearchActive && <PromoPopup />}
    </View>
  );
};

export default ProductList;
