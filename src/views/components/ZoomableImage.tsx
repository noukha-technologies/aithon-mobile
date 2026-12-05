import React from 'react';
import { ImageURISource, StyleSheet } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

// Pinch to zoom, drag to move when zoomed, double-tap to zoom in / reset. Works on Android and iOS.
const ZoomableImage = ({ source, accessibilityLabel }: { source: ImageURISource; accessibilityLabel?: string }) => {
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  // Keep the zoomed page covering the frame: never drag past its edges.
  const clampPan = (value: number, size: number, s: number) => {
    'worklet';
    const max = (size * (s - 1)) / 2;
    return Math.min(max, Math.max(-max, value));
  };

  const reset = () => {
    'worklet';
    scale.value = withTiming(1);
    savedScale.value = 1;
    x.value = withTiming(0);
    y.value = withTiming(0);
    savedX.value = 0;
    savedY.value = 0;
  };

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      scale.value = Math.min(MAX_SCALE, Math.max(1, savedScale.value * e.scale));
      x.value = clampPan(savedX.value, width.value, scale.value);
      y.value = clampPan(savedY.value, height.value, scale.value);
    },
    onDeactivate: () => {
      'worklet';
      if (scale.value < 1.05) reset();
      else {
        savedScale.value = scale.value;
        savedX.value = x.value;
        savedY.value = y.value;
      }
    },
  });

  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      if (scale.value <= 1) return;
      x.value = clampPan(savedX.value + e.translationX, width.value, scale.value);
      y.value = clampPan(savedY.value + e.translationY, height.value, scale.value);
    },
    onDeactivate: () => {
      'worklet';
      savedX.value = x.value;
      savedY.value = y.value;
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      if (scale.value > 1) reset();
      else {
        scale.value = withTiming(DOUBLE_TAP_SCALE);
        savedScale.value = DOUBLE_TAP_SCALE;
      }
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.Image
        source={source}
        resizeMode="contain"
        accessibilityLabel={accessibilityLabel}
        onLayout={(e) => {
          width.value = e.nativeEvent.layout.width;
          height.value = e.nativeEvent.layout.height;
        }}
        style={[StyleSheet.absoluteFill, animated]}
      />
    </GestureDetector>
  );
};

export default ZoomableImage;
