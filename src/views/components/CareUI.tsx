import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, ViewStyle, StyleProp } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import AppText from '@components/AppText';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

// Small building blocks shared by the CareBridge screens.

export const Screen = ({
  title,
  subtitle,
  onBack,
  right,
  children,
  refreshing,
  onRefresh,
  footer,
}: {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: React.ReactNode;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {(title || onBack) && (
        <View style={styles.header}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={24} color={COLORS.text.primary} />
            </TouchableOpacity>
          )}
          <View style={styles.flex}>
            {!!title && (
              <AppText bold size={FONT_SIZES.xl}>
                {title}
              </AppText>
            )}
            {!!subtitle && (
              <AppText variant="secondary" size={FONT_SIZES.sm}>
                {subtitle}
              </AppText>
            )}
          </View>
          {right}
        </View>
      )}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
      >
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: SPACING.md }]}>{footer}</View>}
    </View>
  );
};

export const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <AppText bold size={FONT_SIZES.base} style={styles.section}>
    {children}
  </AppText>
);

export type ChipTone = 'neutral' | 'dark' | 'warning' | 'success';

export const Chip = ({
  label,
  selected,
  onPress,
  tone = 'neutral',
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: ChipTone;
}) => {
  const bg = selected
    ? COLORS.primary
    : { neutral: COLORS.background, dark: COLORS.secondary, warning: COLORS.status.warning, success: COLORS.primaryLight }[tone];
  const fg = selected || tone === 'dark' ? COLORS.white : COLORS.text.primary;
  const body = (
    <View style={[styles.chip, { backgroundColor: bg }, onPress && styles.chipTouch]}>
      <AppText size={FONT_SIZES.sm} style={{ color: fg }}>
        {label}
      </AppText>
    </View>
  );
  return onPress ? (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}>
      {body}
    </TouchableOpacity>
  ) : (
    body
  );
};

export const Chips = ({ children }: { children: React.ReactNode }) => <View style={styles.chips}>{children}</View>;

export const ListRow = ({
  title,
  subtitle,
  right,
  onPress,
  left,
}: {
  title: string;
  subtitle?: string;
  right?: string;
  onPress?: () => void;
  left?: React.ReactNode;
}) => (
  <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress} accessibilityRole="button">
    {left}
    <View style={styles.flex}>
      <AppText size={FONT_SIZES.base} style={styles.rowTitle}>
        {title}
      </AppText>
      {!!subtitle && (
        <AppText variant="secondary" size={FONT_SIZES.sm}>
          {subtitle}
        </AppText>
      )}
    </View>
    {!!right && (
      <AppText variant="secondary" size={FONT_SIZES.sm}>
        {right}
      </AppText>
    )}
    {onPress && <ChevronRight size={18} color={COLORS.text.secondary} />}
  </TouchableOpacity>
);

export const Note = ({ children, tone = 'warning' }: { children: React.ReactNode; tone?: 'warning' | 'info' }) => (
  <View style={[styles.note, { borderLeftColor: COLORS.status[tone] }]}>{children}</View>
);

export const Empty = ({ text }: { text: string }) => (
  <AppText variant="secondary" size={FONT_SIZES.sm} style={styles.empty}>
    {text}
  </AppText>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  iconBtn: { width: 44, height: 44, justifyContent: 'center', marginLeft: -SPACING.md },
  content: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxxl, gap: SPACING.md },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    gap: SPACING.sm,
  },
  card: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  section: { marginTop: SPACING.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: { paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs, borderRadius: RADIUS.md },
  chipTouch: { minHeight: 36, justifyContent: 'center', paddingHorizontal: SPACING.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 52,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowTitle: { fontWeight: '500' },
  note: {
    borderLeftWidth: 3,
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    gap: SPACING.xs,
  },
  empty: { paddingVertical: SPACING.md },
});
