import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from './AppText';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

// Shown right after login while the patient and records load: the shape of the Home screen (F2-1), gently
// pulsing, instead of a blank white screen with a spinner.
const HomeSkeleton = () => {
  const insets = useSafeAreaInsets();
  const pulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const Bone = ({ style }: { style: ViewStyle | ViewStyle[] }) => <Animated.View style={[styles.bone, style, { opacity: pulse }]} />;

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top + SPACING.lg }]}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading your records"
    >
      <View style={styles.row}>
        <View style={styles.flex}>
          <Bone style={{ width: 120, height: 12 }} />
          <Bone style={{ width: 180, height: 26, marginTop: SPACING.sm }} />
        </View>
        <Bone style={styles.avatar} />
      </View>
      <View style={styles.card}>
        <View style={styles.row}>
          <Bone style={styles.photo} />
          <View style={[styles.flex, styles.gap]}>
            <Bone style={{ width: '70%', height: 16 }} />
            <Bone style={{ width: '50%', height: 12 }} />
          </View>
        </View>
        <View style={styles.row}>
          <Bone style={{ width: 90, height: 24 }} />
          <Bone style={{ width: 110, height: 24 }} />
        </View>
      </View>
      <Bone style={{ height: 64, borderRadius: RADIUS.lg }} />
      <Bone style={{ height: 56, borderRadius: RADIUS.lg }} />
      <View style={styles.row}>
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} style={styles.stat} />
        ))}
      </View>
      <AppText variant="secondary" size={FONT_SIZES.sm} style={styles.center}>
        Loading your records…
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white, paddingHorizontal: SPACING.lg, gap: SPACING.md },
  flex: { flex: 1 },
  gap: { gap: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  bone: { backgroundColor: COLORS.background, borderRadius: RADIUS.md },
  avatar: { width: 44, height: 44, borderRadius: RADIUS.full },
  card: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.lg, padding: SPACING.md, gap: SPACING.md },
  photo: { width: 56, height: 56 },
  stat: { flex: 1, height: 56 },
  center: { textAlign: 'center', marginTop: SPACING.sm },
});

export default HomeSkeleton;
