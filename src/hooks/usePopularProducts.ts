import { useProducts } from './useProducts';

export const usePopularProducts = (enabled = true) => {
  return useProducts({
    isPopular: 'true',
    activeOnly: true,
    limit: 8,
    enabled,
  });
};
