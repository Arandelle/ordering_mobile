import React, { useEffect } from 'react';
import { Dimensions, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

const COLORS = ['#C41E3A', '#2D6A2E', '#D4A843', '#ffffff', '#C41E3A', '#2D6A2E'] as const;
const PARTICLE_COUNT = 30;
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const Particle = ({
  left,
  delay,
  duration,
  size,
  opacity,
  color,
}: {
  left: string;
  delay: number;
  duration: number;
  size: number;
  opacity: number;
  color: string;
}) => {
  const translateY = useSharedValue(-10);
  const translateX = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withTiming(SCREEN_HEIGHT + 20, {
        duration,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    translateX.value = withRepeat(
      withTiming(15, { duration: duration * 0.6, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: -10,
          left,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity,
        },
        animatedStyle,
      ]}
    />
  );
};

const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  id: i,
  left: `${(i * 3.3) % 100}%`,
  delay: (i * 600) % 9000,
  duration: 5000 + (i % 6) * 1500,
  size: 3 + (i % 5),
  opacity: 0.4 + (i % 3) * 0.2,
  color: COLORS[i % COLORS.length],
}));

const ChristmasSnow = () => {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        overflow: 'hidden',
      }}>
      {particles.map((p) => (
        <Particle key={p.id} {...p} />
      ))}
    </View>
  );
};

export default ChristmasSnow;
