import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

const COLORS = ['#C41E3A', '#2D6A2E', '#D4A843', '#2E5FA8'] as const;
const BULB_COUNT = 14;

const Bulb = ({ color, delay }: { color: string; delay: number }) => {
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={{ flex: 1, alignItems: 'center', paddingTop: 14 }}>
      {/* Wire cap */}
      <View
        style={{
          width: 3,
          height: 4,
          backgroundColor: '#555',
          borderRadius: 1,
          marginBottom: -1,
        }}
      />
      {/* Bulb */}
      <Animated.View
        style={[
          {
            width: 10,
            height: 13,
            borderBottomLeftRadius: 5,
            borderBottomRightRadius: 5,
            backgroundColor: color,
          },
          animatedStyle,
        ]}
      />
    </View>
  );
};

const ChristmasLights = () => {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 36,
        zIndex: 45,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'flex-start',
      }}>
      {/* Wire */}
      <View
        style={{
          position: 'absolute',
          top: 8,
          left: 0,
          right: 0,
          height: 16,
          borderBottomWidth: 2,
          borderBottomColor: 'rgba(45,106,46,0.3)',
          borderBottomLeftRadius: 100,
          borderBottomRightRadius: 100,
        }}
      />
      {Array.from({ length: BULB_COUNT }, (_, i) => (
        <Bulb key={i} color={COLORS[i % COLORS.length]} delay={i * 300} />
      ))}
    </View>
  );
};

export default ChristmasLights;
