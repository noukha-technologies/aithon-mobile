import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  ChevronRight,
  ClipboardList,
  FileText,
  FlaskConical,
  IndianRupee,
  LucideIcon,
  Mic,
  ScanLine,
  TriangleAlert,
  UserRound,
} from 'lucide-react-native';
import AppText from '@components/AppText';
import { Card, Chip, Chips, Empty, ListRow, Note, Screen, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { useAppSelector } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { useAppNavigation } from '@navigation/types';
import { formatShort, patientLine, RecordType, TYPE_LABELS, UNKNOWN_HOSPITAL } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms, ws } from '@config/measurements.config';

const TYPE_ICON: Record<RecordType, LucideIcon> = {
  prescription: FileText,
  test: FlaskConical,
  scan: ScanLine,
  discharge: ClipboardList,
  bill: IndianRupee,
};

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

// Small icon tile at the start of a "Recently added" row (bills stay neutral).
const TypeTile = ({ type }: { type: RecordType }) => {
  const Icon = TYPE_ICON[type];
  const bill = type === 'bill';
  return (
    <View style={[styles.typeTile, bill && styles.typeTileBill]}>
      <Icon size={ms(18)} color={bill ? COLORS.text.secondary : COLORS.primary} />
    </View>
  );
};

// F2-1 Home: patient card with allergy, one big Emergency button, voice button under it.
const HomeScreen = () => {
  const nav = useAppNavigation();
  const user = useAppSelector(selectUser);
  const { patient, records, loading, error, refresh } = useCare();

  if (!patient) {
    return (
      <Screen title="Home" refreshing={loading} onRefresh={refresh}>
        {error ? (
          <Note>
            <AppText>{error}</AppText>
          </Note>
        ) : (
          <Empty text="Loading…" />
        )}
      </Screen>
    );
  }

  const hospitals = new Set(records.map((r) => r.hospital).filter((h) => h !== UNKNOWN_HOSPITAL));
  const doctors = new Set(records.map((r) => r.doctor && `${r.hospital}|${r.doctor}`).filter(Boolean));
  const bills = records.filter((r) => r.type === 'bill').length;
  const stats = [
    { n: hospitals.size, label: 'Hospitals' },
    { n: doctors.size, label: 'Doctors' },
    { n: records.length - bills, label: 'Records' },
    { n: bills, label: 'Bills' },
  ];
  const recent = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);

  return (
    <Screen refreshing={loading} onRefresh={refresh}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <AppText style={styles.greeting}>Hi {user?.name?.split(' ')[0] ?? 'there'} · caring for</AppText>
          <AppText style={styles.name}>{patient.name}</AppText>
        </View>
        <TouchableOpacity
          style={styles.avatar}
          onPress={() => nav.navigate('Profile')}
          accessibilityRole="button"
          accessibilityLabel="Profile"
        >
          <UserRound size={ms(20)} color={COLORS.tabInactive} />
        </TouchableOpacity>
      </View>

      <View style={styles.patientCard}>
        <TouchableOpacity
          style={styles.patientRow}
          onPress={() => nav.navigate('Setup')}
          accessibilityRole="button"
          accessibilityHint="Edit profile"
        >
          <View style={styles.photo}>
            <AppText style={styles.photoText}>{initials(patient.name)}</AppText>
          </View>
          <View style={styles.flex}>
            <AppText style={styles.patientLine}>{patientLine(patient, patient.bloodGroup) || 'Patient'}</AppText>
            <AppText style={styles.editHint}>Edit profile</AppText>
          </View>
          <ChevronRight size={ms(18)} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={styles.patientChips}>
          <Chips>
            {patient.allergies.map((a) => (
              <Chip key={a} label={`Allergy: ${a}`} tone="danger" />
            ))}
            {patient.knownConditions.map((c) => (
              <Chip key={c} label={c} />
            ))}
            {patient.noKnownAllergies && <Chip label="No known allergies" />}
          </Chips>
        </View>
        <View style={styles.abhaRow}>
          <AppText style={styles.abha}>ABHA: not linked (simulated)</AppText>
        </View>
      </View>

      <TouchableOpacity style={styles.emergency} onPress={() => nav.navigate('Emergency')} accessibilityRole="button">
        <View style={styles.emergencyTile}>
          <TriangleAlert size={ms(22)} color={COLORS.white} />
        </View>
        <View style={styles.flex}>
          <AppText style={styles.emergencyTitle}>Emergency summary</AppText>
          <AppText style={styles.emergencySub}>Allergy, conditions, key records</AppText>
        </View>
        <ChevronRight size={ms(18)} color={COLORS.white} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.voice} onPress={() => nav.navigate('Voice')} accessibilityRole="button">
        <View style={styles.micTile}>
          <Mic size={ms(20)} color={COLORS.white} />
        </View>
        <View style={styles.flex}>
          <AppText style={styles.voiceTitle}>Ask for a record by voice</AppText>
          <AppText style={styles.voiceSub}>“Show the last discharge summary”</AppText>
        </View>
      </TouchableOpacity>

      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <AppText style={styles.statValue}>{s.n}</AppText>
            <AppText style={styles.statLabel}>{s.label}</AppText>
          </View>
        ))}
      </View>

      <SectionTitle>Recently added</SectionTitle>
      {recent.length === 0 && <Empty text="No records yet. Tap Add to save a prescription or report." />}
      {recent.length > 0 && (
        <Card style={styles.recentCard}>
          {/* Negative margin tucks the last row's divider under the card edge. */}
          <View style={styles.recentList}>
            {recent.map((r) => (
              <ListRow
                key={r.id}
                left={<TypeTile type={r.type} />}
                title={TYPE_LABELS[r.type]}
                subtitle={r.doctor ?? r.hospital}
                right={formatShort(r.date ?? r.createdAt)}
                onPress={() => nav.navigate('Record', { recordId: r.id })}
              />
            ))}
          </View>
        </Card>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', paddingTop: SPACING.lg },
  greeting: { ...TYPO.body, color: COLORS.text.secondary },
  name: { ...TYPO.screenTitle, color: COLORS.text.primary, marginTop: hs(2) },
  avatar: {
    width: ms(44),
    height: ms(44),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  patientRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
    padding: ws(14),
    backgroundColor: COLORS.primaryLight,
  },
  photo: {
    width: ms(48),
    height: ms(48),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoText: { ...TYPO.sectionTitle, color: COLORS.white },
  patientLine: { ...TYPO.cardTitle, color: COLORS.text.primary },
  editHint: { ...TYPO.caption, color: COLORS.primaryDark, marginTop: hs(2) },
  patientChips: { paddingHorizontal: ws(14), paddingVertical: SPACING.md },
  abhaRow: {
    paddingHorizontal: ws(14),
    paddingVertical: ws(10),
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  abha: { ...TYPO.caption, color: COLORS.text.secondary },
  emergency: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: ws(14),
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.danger.fill,
  },
  emergencyTile: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(10),
    backgroundColor: COLORS.danger.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: { ...TYPO.button, color: COLORS.white },
  emergencySub: { ...TYPO.caption, color: COLORS.danger.surface, marginTop: hs(2) },
  voice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  micTile: {
    width: ms(40),
    height: ms(40),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceTitle: { ...TYPO.cardTitle, color: COLORS.text.primary },
  voiceSub: { ...TYPO.caption, color: COLORS.text.secondary, marginTop: hs(2) },
  stats: { flexDirection: 'row', gap: SPACING.sm },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: hs(2),
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingVertical: ws(10),
    paddingHorizontal: SPACING.xs,
  },
  statValue: { ...TYPO.statValue, color: COLORS.primary },
  statLabel: { ...TYPO.caption, color: COLORS.text.secondary },
  recentCard: { paddingVertical: 0, gap: 0, overflow: 'hidden' },
  recentList: { marginBottom: -1 },
  typeTile: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(10),
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeTileBill: { backgroundColor: COLORS.surfaceMuted },
});

export default HomeScreen;
