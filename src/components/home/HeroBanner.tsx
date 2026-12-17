import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface HeroBannerProps {
  onOrderNow?: () => void;
  christmasEnabled?: boolean;
}

const HeroBanner = ({ onOrderNow, christmasEnabled }: HeroBannerProps) => {
  return (
    <View className="w-full bg-[#1C1714] px-6 py-14">
      {/* Kicker */}
      <Text
        className="mb-2 text-[11px] font-bold uppercase tracking-[3px]"
        style={{ color: '#ef4501' }}>
        Est. Makati City
      </Text>

      {/* Christmas greeting */}
      {christmasEnabled && (
        <Text className="mb-4 text-[11px] font-semibold tracking-[2px] text-[#F6EFE3]/60">
          🎄 Merry Christmas
        </Text>
      )}

      {/* Headline */}
      <View className="flex-row flex-wrap items-start">
        <Text className="mb-4 text-4xl font-black leading-[38px] text-[#F6EFE3]">
          Harrison House of{'\n'}
          <Text className="italic" style={{ color: '#ef4501' }}>
            Inasal
          </Text>{' '}
          & BBQ
        </Text>
        {christmasEnabled && (
          <Text style={{ fontSize: 36, marginLeft: 4, marginTop: -8 }}>
            🎅
          </Text>
        )}
      </View>

      {/* Blurb */}
      <Text className="mb-6 max-w-[300px] text-sm leading-relaxed text-[#F6EFE3]/80">
        Charcoal-kissed inasal and handcrafted BBQ, rooted in Filipino tradition
        and served with barkada vibes. From our grill to your table.
      </Text>

      {/* CTA */}
      <TouchableOpacity
        onPress={onOrderNow}
        activeOpacity={0.85}
        className="self-start rounded-lg px-7 py-3.5"
        style={{ backgroundColor: '#ef4501' }}>
        <Text className="text-sm font-bold uppercase tracking-widest text-white">
          Order Now
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default HeroBanner;
