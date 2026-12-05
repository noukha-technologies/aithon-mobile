import React, { useEffect, useState } from 'react';
import { Image, ImageURISource, RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, ViewStyle, StyleProp } from 'react-native';
import careService from '@api/care/care.service';
import { MedicalDocument } from '@api/care/care.types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import AppText from '@components/AppText';
import { COLORS } from '@config/colors.config';
import { FONTS } from '@config/fonts.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms, ws } from '@config/measurements.config';

// Building blocks shared by the CareAI screens, in the 1Setu customer app's style:
// grey screen, white cards with a hairline, 16 gutter, green for brand and selection.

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
            <TouchableOpacity onPress={onBack} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={ms(22)} color={COLORS.text.primary} />
            </TouchableOpacity>
          )}
          <View style={styles.flex}>
            {!!title && (
              <AppText style={styles.title} numberOfLines={1}>
                {title}
              </AppText>
            )}
            {!!subtitle && (
              <AppText style={styles.subtitle} numberOfLines={1}>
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
        refreshControl={
          onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} colors={[COLORS.primary]} /> : undefined
        }
      >
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.md }]}>{footer}</View>}
    </View>
  );
};

export const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.card, style]}>{children}</View>
);

// `caps` is the small supporting heading (was upper-case in the wireframe; sentence case now, as in 1Setu).
export const SectionTitle = ({ children, caps }: { children: React.ReactNode; caps?: boolean }) => (
  <AppText style={caps ? styles.sectionSmall : styles.section}>{children}</AppText>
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
    {options.map((o) => {
      const active = value === o.value;
      return (
        <TouchableOpacity
          key={o.value}
          style={[styles.segItem, active && styles.segActive]}
          onPress={() => onChange(o.value)}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
        >
          <AppText style={[styles.segLabel, active && styles.segLabelActive]}>{o.label}</AppText>
        </TouchableOpacity>
      );
    })}
  </View>
);

/** neutral: grey info chip · dark: brand tint (category) · outline: white with hairline · danger: allergy. */
export type ChipTone = 'neutral' | 'dark' | 'outline' | 'danger';

const CHIP_TONE: Record<ChipTone, { bg: string; fg: string; border?: string }> = {
  neutral: { bg: COLORS.surfaceMuted, fg: COLORS.text.primary },
  dark: { bg: COLORS.primaryLight, fg: COLORS.primaryDark },
  outline: { bg: COLORS.surface, fg: COLORS.text.primary, border: COLORS.border },
  danger: { bg: COLORS.danger.surface, fg: COLORS.danger.text },
};

// A tappable chip is a filter / picker option: outlined when off, solid green when selected.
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
  const t = selected
    ? { bg: COLORS.primary, fg: COLORS.white, border: COLORS.primary }
    : onPress
      ? { bg: COLORS.surface, fg: COLORS.text.primary, border: COLORS.borderStrong }
      : CHIP_TONE[tone];
  const body = (
    <View style={[styles.chip, onPress && styles.chipTouch, { backgroundColor: t.bg }, !!t.border && { borderColor: t.border, borderWidth: 1 }]}>
      <AppText style={[styles.chipLabel, { color: t.fg }]}>{label}</AppText>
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
      <AppText style={styles.rowTitle}>{title}</AppText>
      {!!subtitle && <AppText style={styles.rowSubtitle}>{subtitle}</AppText>}
    </View>
    {!!right && <AppText style={styles.rowSubtitle}>{right}</AppText>}
    {onPress && <ChevronRight size={ms(18)} color={COLORS.text.muted} />}
  </TouchableOpacity>
);

// Grey box for notes. `dashed` is the amber "check with family" note (something may be missing or old).
export const Note = ({ children, dashed }: { children: React.ReactNode; dashed?: boolean }) => (
  <View style={[styles.note, dashed && styles.noteWarning]}>{children}</View>
);

export const Empty = ({ text }: { text: string }) => <AppText style={styles.empty}>{text}</AppText>;

// Thumbnail of one uploaded file: the photo itself, or a green "PDF" tile.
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
      <View style={[box, styles.center, pdf && styles.thumbPdf]}>
        {pdf && <AppText style={styles.pdfLabel}>PDF</AppText>}
      </View>
    );
  }
  return src ? <Image source={src} style={box as any} resizeMode="cover" /> : <View style={box} />;
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backBtn: {
    width: ms(40),
    height: ms(40),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...TYPO.pageTitle, color: COLORS.text.primary },
  subtitle: { ...TYPO.caption, color: COLORS.text.secondary, marginTop: hs(2) },
  content: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xs, paddingBottom: SPACING.xxxl, gap: SPACING.md },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  card: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: ws(14),
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  section: { ...TYPO.sectionTitle, color: COLORS.text.primary, marginTop: SPACING.sm },
  sectionSmall: { ...TYPO.label, color: COLORS.text.secondary, marginTop: SPACING.sm },
  segTrack: { flexDirection: 'row', backgroundColor: COLORS.surfaceMuted, borderRadius: RADIUS.lg, padding: ws(4) },
  segItem: { flex: 1, minHeight: hs(38), alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.md },
  segActive: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  segLabel: { ...TYPO.label, color: COLORS.text.secondary },
  segLabelActive: { fontFamily: FONTS.semiBold, color: COLORS.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: { paddingHorizontal: ws(10), paddingVertical: hs(4), borderRadius: RADIUS.full, alignSelf: 'flex-start' },
  chipTouch: { minHeight: hs(36), justifyContent: 'center', paddingHorizontal: SPACING.md },
  chipLabel: { ...TYPO.chip },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: hs(56),
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowTitle: { ...TYPO.bodyStrong, color: COLORS.text.primary },
  rowSubtitle: { ...TYPO.caption, color: COLORS.text.secondary, marginTop: hs(2) },
  note: {
    backgroundColor: COLORS.surfaceMuted,
    padding: ws(14),
    borderRadius: RADIUS.lg,
    gap: SPACING.xs,
  },
  noteWarning: { backgroundColor: COLORS.warning.surface },
  empty: { ...TYPO.body, color: COLORS.text.muted, textAlign: 'center', paddingVertical: SPACING.xl },
  thumb: { borderRadius: RADIUS.md, backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
  thumbPdf: { backgroundColor: COLORS.surface, borderColor: COLORS.primary, borderWidth: 1.5 },
  pdfLabel: { ...TYPO.chip, fontFamily: FONTS.bold, color: COLORS.primary },
});
