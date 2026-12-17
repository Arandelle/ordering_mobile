import { apiClient } from '@/lib/apiClient';
import { useQuery } from '@tanstack/react-query';

export interface Banner {
  url: string;
  publicId: string;
}

interface BannersResponse {
  data: Banner[];
}

const bannerKeys = {
  all: ['banners'] as const,
  list: () => [...bannerKeys.all, 'list'] as const,
};

export function useBanners() {
  return useQuery<BannersResponse, Error, Banner[]>({
    queryKey: bannerKeys.list(),
    queryFn: () => apiClient.get<BannersResponse>('/public/banners'),
    staleTime: 1000 * 60 * 5,
    retry: 2,
    select: (res) => res.data ?? [],
  });
}
