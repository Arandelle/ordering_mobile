import React, { useEffect, useState } from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { X } from 'lucide-react-native';
import { useBanners } from '@/hooks/useBanners';
import DynamicImage from '@/components/ui/DynamicImage';

const STORAGE_KEY = 'v2_promo_popup_dismissed';
const COOLDOWN_MS = 60 * 60 * 1000; // 1 hour

const PromoPopup = () => {
  const { data: banners } = useBanners();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkCooldown = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const dismissedAt = parseInt(stored, 10);
          if (Date.now() - dismissedAt < COOLDOWN_MS) return;
        }
      } catch {
        // AsyncStorage unavailable — show anyway
      }

      if (!cancelled) {
        setTimeout(() => {
          if (!cancelled) setVisible(true);
        }, 800);
      }
    };

    checkCooldown();
    return () => {
      cancelled = true;
    };
  }, []);

  const bannerUrl = banners?.[0]?.url;
  if (!bannerUrl || !visible) return null;

  const handleClose = async () => {
    setVisible(false);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        {/* Close button */}
        <TouchableOpacity
          onPress={handleClose}
          activeOpacity={0.8}
          className="absolute right-6 top-16 z-10 h-9 w-9 items-center justify-center rounded-full bg-black/50">
          <X size={18} color="#fff" />
        </TouchableOpacity>

        {/* Popup card */}
        <View className="w-full max-w-[340px] overflow-hidden rounded-xl bg-white">
          {/* Banner image */}
          <View style={{ aspectRatio: 4 / 3, backgroundColor: '#f5f0ed' }}>
            <DynamicImage
              src={bannerUrl}
              variant="product"
              alt="Promotion"
              containerStyle={{ width: '100%', height: '100%' }}
            />
          </View>

          {/* Editorial text section */}
          <View className="items-center px-6 py-5">
            <Text className="mb-1.5 text-[10px] font-bold uppercase tracking-[2px] text-brand-500">
              Limited Time
            </Text>
            <Text className="mb-2 text-center text-2xl font-black leading-tight text-gray-900">
              Special Offers
            </Text>
            <Text className="text-center text-sm text-gray-400">
              Visit us today and enjoy our latest promos!
            </Text>

            {/* Divider */}
            <View className="mt-4 h-px w-full bg-gray-100" />
            <Text className="mt-3 text-[11px] text-gray-300">
              Tap outside to close
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default PromoPopup;
