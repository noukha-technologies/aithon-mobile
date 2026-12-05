import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ClipboardList, Loader, UserRound } from 'lucide-react-native';
import AppText from '@components/AppText';
import AppButton from '@components/AppButton';
import { Card, Chip, Chips, Empty, ListRow, Note, Screen, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { useAppSelector } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { useAppNavigation } from '@navigation/types';
import { formatDate, KIND_LABELS, patientLine } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

const HomeScreen = () => {
  const nav = useAppNavigation();
  const user = useAppSelector(selectUser);
  const { patient, session, history, loading, error, refresh } = useCare();

  if (!patient || !history) {
    return (
      <Screen title="CareBridge" refreshing={loading} onRefresh={refresh}>
        {error ? <Note>{<AppText>{error}</AppText>}</Note> : <Empty text="Loading…" />}
      </Screen>
    );
  }

  const { counts, documents, gaps } = history;
  const processing = documents.filter((d) => d.status === 'processing' || d.status === 'uploaded').length;
  const recent = [...documents].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const stats = [
    { n: history.providers.length, label: 'Providers' },
    { n: counts.documents, label: 'Records' },
    { n: counts.facts, label: 'Details' },
    { n: counts.pendingVerification, label: 'To check' },
  ];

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
        <AppText bold size={FONT_SIZES.md}>
          {patientLine(patient) || 'Patient'}
          {patient.relation ? ` · your ${patient.relation}` : ''}
        </AppText>
        <AppText variant="secondary" size={FONT_SIZES.sm}>
          ABHA: not linked (simulated)
        </AppText>
        <Chips>
          {patient.knownConditions.map((c) => (
            <Chip key={c} label={c} />
          ))}
          {patient.allergies.map((a) => (
            <Chip key={a} label={`Allergy: ${a}`} tone="dark" />
          ))}
          {patient.noKnownAllergies && <Chip label="No known allergies" />}
        </Chips>
        <TouchableOpacity onPress={() => nav.navigate('Setup')} accessibilityRole="button">
          <AppText variant="green" size={FONT_SIZES.sm}>
            Edit profile
          </AppText>
        </TouchableOpacity>
      </Card>

      <AppButton
        label="Summary for the doctor"
        variant="secondary"
        size="lg"
        fullWidth
        leftIcon={<ClipboardList size={22} color={COLORS.white} />}
        onPress={() => nav.navigate('Summary')}
      />
      {session && (
        <AppText variant="secondary" size={FONT_SIZES.sm}>
          Preparing for {session.specialty}
          {session.doctorName ? ` with ${session.doctorName}` : ''}
          {session.appointmentAt ? ` · ${formatDate(session.appointmentAt)}` : ''}
        </AppText>
      )}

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

      {processing > 0 && (
        <Note tone="info">
          <View style={styles.inline}>
            <Loader size={16} color={COLORS.status.info} />
            <AppText size={FONT_SIZES.sm}>Reading {processing} record(s)… details appear in a moment.</AppText>
          </View>
        </Note>
      )}
      {counts.pendingVerification > 0 && (
        <Note>
          <AppText size={FONT_SIZES.sm}>
            {counts.pendingVerification} details need your check before the doctor can see them.
          </AppText>
          <AppButton label="Check details" variant="outline" size="sm" onPress={() => nav.navigate('Summary')} />
        </Note>
      )}
      {gaps.length > 0 && (
        <Note>
          <AppText size={FONT_SIZES.sm}>Missing for this visit: {gaps.map((g) => g.label).join(', ')}</AppText>
        </Note>
      )}

      <SectionTitle>Recently added</SectionTitle>
      {recent.length === 0 && <Empty text="No records yet. Tap Scan to add a prescription or report." />}
      {recent.map((d) => (
        <ListRow
          key={d.id}
          title={`${KIND_LABELS[d.kind]} · ${d.provider.name ?? 'Unknown provider'}`}
          subtitle={d.status === 'extracted' ? `${d.factCount} details` : d.status}
          right={formatDate(d.docDate)}
          onPress={() => nav.navigate('Document', { documentId: d.id })}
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
    alignItems: 'center',
    justifyContent: 'center',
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
  inline: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' },
});

export default HomeScreen;
