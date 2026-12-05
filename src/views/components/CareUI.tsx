import React, { useEffect, useState } from 'react';
import { Image, ImageURISource, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, ViewStyle, StyleProp } from 'react-native';
import careService from '@api/care/care.service';
import { MedicalDocument } from '@api/care/care.types';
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

export const SectionTitle = ({ children, caps }: { children: React.ReactNode; caps?: boolean }) => (
  <AppText
    bold={!caps}
    variant={caps ? 'secondary' : 'primary'}
    size={caps ? FONT_SIZES.xs : FONT_SIZES.base}
    style={[styles.section, caps && styles.caps]}
  >
    {caps && typeof children === 'string' ? children.toUpperCase() : children}
  </AppText>
);

// Two or three equal tabs in a grey track (Folders / Timeline, Records / Tests / Bills).
export const Segmented = <T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) => (
  <View style={styles.segTrack}>
    {options.map((o) => (
      <TouchableOpacity
        key={o.value}
        style={[styles.segItem, value === o.value && styles.segActive]}
        onPress={() => onChange(o.value)}
        accessibilityRole="tab"
        accessibilityState={{ selected: value === o.value }}
      >
        <AppText size={FONT_SIZES.sm} bold={value === o.value}>
          {o.label}
        </AppText>
      </TouchableOpacity>
    ))}
  </View>
);

export type ChipTone = 'neutral' | 'dark' | 'outline';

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
  const dark = selected || tone === 'dark';
  const bg = dark ? COLORS.primary : tone === 'outline' ? COLORS.white : COLORS.background;
  const fg = dark ? COLORS.white : COLORS.text.primary;
  const body = (
    <View
      style={[
        styles.chip,
        { backgroundColor: bg },
        (tone === 'outline' || (onPress && !dark)) && styles.chipOutline,
        onPress && styles.chipTouch,
      ]}
    >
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

// Grey box for notes; dashed for "check with family" style warnings.
export const Note = ({ children, dashed }: { children: React.ReactNode; dashed?: boolean }) => (
  <View style={[styles.note, dashed && styles.noteDashed]}>{children}</View>
);

export const Empty = ({ text }: { text: string }) => (
  <AppText variant="secondary" size={FONT_SIZES.sm} style={styles.empty}>
    {text}
  </AppText>
);

// Thumbnail of one uploaded file: the photo itself, or a "PDF" tile.
export const DocThumb = ({
  doc,
  size = 48,
  height,
  style,
}: {
  doc?: MedicalDocument;
  size?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) => {
  const [src, setSrc] = useState<ImageURISource | null>(null);
  const pdf = doc?.file.mime === 'application/pdf';
  useEffect(() => {
    if (doc && !pdf) careService.fileSource(doc.id).then(setSrc);
  }, [doc, pdf]);
  const box = [styles.thumb, { width: size, height: height ?? size }, style];
  if (!doc || pdf) {
    return (
      <View style={[box, styles.center]}>
        {pdf && (
          <AppText bold size={FONT_SIZES.xs}>
            PDF
          </AppText>
        )}
      </View>
    );
  }
  return src ? <Image source={src} style={box as any} resizeMode="cover" /> : <View style={box} />;
};

const styles = StyleSheet.create({
  thumb: { borderRadius: RADIUS.md, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  center: { alignItems: 'center', justifyContent: 'center' },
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
  caps: { letterSpacing: 0.5 },
  segTrack: { flexDirection: 'row', backgroundColor: COLORS.background, borderRadius: RADIUS.md, padding: SPACING.xs },
  segItem: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.sm },
  segActive: { backgroundColor: COLORS.white },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: { paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs, borderRadius: RADIUS.md },
  chipTouch: { minHeight: 36, justifyContent: 'center', paddingHorizontal: SPACING.md, borderRadius: RADIUS.full },
  chipOutline: { borderWidth: 1, borderColor: COLORS.border },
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
    backgroundColor: COLORS.background,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    gap: SPACING.xs,
  },
  noteDashed: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.text.secondary,
  },
  empty: { paddingVertical: SPACING.md },
});
