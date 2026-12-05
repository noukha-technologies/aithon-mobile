import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Mic, TriangleAlert, UserRound } from 'lucide-react-native';
import AppText from '@components/AppText';
import { Card, Chip, Chips, Empty, ListRow, Note, Screen, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { useAppSelector } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { useAppNavigation } from '@navigation/types';
import { formatShort, patientLine, TYPE_LABELS, UNKNOWN_HOSPITAL } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

// F2-1 Home: patient card with allergy, one big Emergency button, voice button under it.
const HomeScreen = () => {
  const nav = useAppNavigation();
  const user = useAppSelector(selectUser);
  const { patient, records, store, loading, error, refresh } = useCare();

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
          <AppText variant="secondary" size={FONT_SIZES.sm}>
            Hi {user?.name?.split(' ')[0] ?? 'there'} · caring for
          </AppText>
          <AppText bold size={FONT_SIZES.xxl}>
            {patient.name}
          </AppText>
        </View>
        <TouchableOpacity
          style={styles.avatar}
          onPress={() => nav.navigate('Profile')}
          accessibilityRole="button"
          accessibilityLabel="Profile"
        >
          <UserRound size={22} color={COLORS.text.secondary} />
        </TouchableOpacity>
      </View>

      <Card>
        <TouchableOpacity
          style={styles.patientRow}
          onPress={() => nav.navigate('Setup')}
          accessibilityRole="button"
          accessibilityHint="Edit profile"
        >
          <View style={styles.photo}>
            <AppText variant="secondary" size={FONT_SIZES.xs}>
              Photo
            </AppText>
          </View>
          <View style={styles.flex}>
            <AppText bold size={FONT_SIZES.md}>
              {patientLine(patient, store.bloodGroup) || 'Patient'}
            </AppText>
            <AppText variant="secondary" size={FONT_SIZES.sm}>
              ABHA: not linked (simulated)
            </AppText>
          </View>
        </TouchableOpacity>
        <Chips>
          {patient.knownConditions.map((c) => (
            <Chip key={c} label={c} />
          ))}
          {patient.allergies.map((a) => (
            <Chip key={a} label={`Allergy: ${a}`} tone="dark" />
          ))}
          {patient.noKnownAllergies && <Chip label="No known allergies" />}
        </Chips>
      </Card>

      <TouchableOpacity style={styles.emergency} onPress={() => nav.navigate('Emergency')} accessibilityRole="button">
        <TriangleAlert size={24} color={COLORS.white} />
        <AppText variant="white" bold size={FONT_SIZES.lg}>
          Emergency summary
        </AppText>
      </TouchableOpacity>
      <TouchableOpacity style={styles.voice} onPress={() => nav.navigate('Voice')} accessibilityRole="button">
        <Mic size={22} color={COLORS.text.primary} />
        <AppText size={FONT_SIZES.md}>Ask for a record by voice</AppText>
      </TouchableOpacity>

      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <AppText bold size={FONT_SIZES.lg}>
              {s.n}
            </AppText>
            <AppText variant="secondary" size={FONT_SIZES.xs}>
              {s.label}
            </AppText>
          </View>
        ))}
      </View>

      <SectionTitle>Recently added</SectionTitle>
      {recent.length === 0 && <Empty text="No records yet. Tap Add to save a prescription or report." />}
      {recent.map((r) => (
        <ListRow
          key={r.id}
          title={`${TYPE_LABELS[r.type]} · ${r.doctor ?? r.hospital}`}
          right={formatShort(r.date ?? r.createdAt)}
          onPress={() => nav.navigate('Record', { recordId: r.id })}
        />
      ))}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', paddingTop: SPACING.lg },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
  photo: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.text.disabled,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergency: {
    height: 64,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  voice: {
    height: 56,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  stats: { flexDirection: 'row', gap: SPACING.sm },
  stat: {
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
  },
});

export default HomeScreen;
