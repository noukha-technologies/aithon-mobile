import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { Info, TriangleExclamationPoint } from 'lucide-react-native';
import { Card, Chip, DocThumb, Empty, ListRow, Note, Screen, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { RootStackParamList } from '@navigation/types';
import { ageOf, CareRecord, filesLabel, formatDate, formatMade, monthsSince } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms, ws } from '@config/measurements.config';

type Props = NativeStackScreenProps<RootStackParamList, 'Emergency'>;

// Shared by the Emergency summary (F2-2), Doctor Mode (F2-3) and the shared summary text (F3-3).
// Bills are left out: the summary is the medical history.
export const summaryParts = (records: CareRecord[]) => {
  const medical = records.filter((r) => r.type !== 'bill');
  const byCategory = new Map<string, CareRecord[]>();
  for (const r of medical) byCategory.set(r.category, [...(byCategory.get(r.category) ?? []), r]);
  const categories = [...byCategory.entries()]
    .map(([name, recs]) => ({ name, count: recs.length, latest: recs[0] }))
    .sort((a, b) => b.count - a.count);
  const prescription = medical.find((r) => r.type === 'prescription');
  const discharge = medical.find((r) => r.type === 'discharge');

  // Date-based gaps only; nothing is read from the documents.
  const checks: string[] = [];
  if (!medical.length) checks.push('No records saved yet. Add the latest prescription and any discharge summary.');
  else if (!prescription) checks.push('No prescription saved');
  else if ((monthsSince(prescription.date) ?? 0) >= 6) checks.push(`Latest prescription is ${monthsSince(prescription.date)} months old`);
  return { categories, prescription, discharge, checks };
};

export const QuickOpenCard = ({ label, record, onPress }: { label: string; record?: CareRecord; onPress: () => void }) =>
  record ? (
    <TouchableOpacity style={styles.quick} onPress={onPress} accessibilityRole="button">
      <DocThumb doc={record.files[0]} size={0} height={hs(48)} style={styles.quickThumb} />
      <AppText style={styles.quickTitle}>{label}</AppText>
      <AppText style={styles.caption}>
        {filesLabel(record)} · {formatDate(record.date)}
      </AppText>
    </TouchableOpacity>
  ) : (
    <View style={[styles.quick, styles.quickEmpty]}>
      <AppText style={styles.quickTitle}>{label}</AppText>
      <AppText style={styles.caption}>Not saved yet</AppText>
    </View>
  );

// F2-2 Emergency summary: allergy + known conditions from the profile, records grouped by category.
const EmergencyScreen = ({ navigation }: Props) => {
  const { patient, records } = useCare();
  const [madeAt] = useState(() => new Date());
  const { categories, prescription, discharge, checks } = summaryParts(records);

  const allergies = patient?.allergies ?? [];
  const age = ageOf(patient?.dob);

  return (
    <Screen
      onBack={navigation.goBack}
      title="Emergency summary"
      subtitle={[patient?.name, age != null && `${age}`, patient?.bloodGroup, `made ${formatMade(madeAt)}`].filter(Boolean).join(' · ')}
      footer={
        <View style={styles.row}>
          <AppButton label="Doctor Mode" style={styles.flex} onPress={() => navigation.navigate('DoctorMode')} />
          <AppButton label="Share PDF" variant="outline" style={styles.flex} onPress={() => navigation.navigate('Main', { screen: 'Family' })} />
        </View>
      }
    >
      <View style={styles.allergy}>
        <TriangleExclamationPoint size={ms(22)} color={COLORS.danger.text} />
        <AppText style={styles.allergyText}>
          {allergies.length ? `Allergy: ${allergies.join(', ')}` : patient?.noKnownAllergies ? 'No known allergies' : 'Allergies not recorded'}
        </AppText>
        <AppText style={styles.allergySource}>from profile</AppText>
      </View>
      {!!patient?.knownConditions.length && (
        <View style={styles.conditions}>
          <AppText style={styles.caption}>Known conditions:</AppText>
          {patient.knownConditions.map((c) => (
            <Chip key={c} label={c} tone="outline" />
          ))}
        </View>
      )}

      <SectionTitle caps>Records by category</SectionTitle>
      <Card style={styles.box}>
        {categories.map((c) => (
          <ListRow
            key={c.name}
            title={c.name}
            subtitle={`${c.count} doc${c.count > 1 ? 's' : ''} · latest ${formatDate(c.latest.date)} · ${c.latest.hospital}`}
            onPress={() => navigation.navigate('Folder', { category: c.name })}
          />
        ))}
        {!categories.length && <Empty text="No records yet." />}
      </Card>

      <SectionTitle caps>Quick open</SectionTitle>
      <View style={styles.row}>
        <QuickOpenCard
          label="Latest prescription"
          record={prescription}
          onPress={() => prescription && navigation.navigate('Record', { recordId: prescription.id })}
        />
        <QuickOpenCard
          label="Last discharge"
          record={discharge}
          onPress={() => discharge && navigation.navigate('Record', { recordId: discharge.id })}
        />
      </View>

      {checks.map((c) => (
        <Note key={c} dashed>
          <View style={styles.checkRow}>
            <Info size={ms(18)} color={COLORS.warning.text} />
            <View style={styles.flex}>
              <AppText style={styles.checkTitle}>Check with family</AppText>
              <AppText style={styles.checkText}>{c}</AppText>
            </View>
          </View>
        </Note>
      ))}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: SPACING.sm },
  caption: { ...TYPO.caption, color: COLORS.text.secondary },
  allergy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.danger.surface,
    borderWidth: 1,
    borderColor: COLORS.danger.border,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    paddingHorizontal: ws(14),
  },
  allergyText: { ...TYPO.sectionTitle, flex: 1, color: COLORS.danger.strong },
  allergySource: { ...TYPO.tab, color: COLORS.danger.text },
  conditions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  box: { paddingVertical: 0, gap: 0 },
  quick: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: ws(10),
    gap: SPACING.xs,
  },
  quickThumb: { width: '100%' },
  quickTitle: { ...TYPO.bodyStrong, color: COLORS.text.primary },
  quickEmpty: { justifyContent: 'flex-end', minHeight: hs(100) },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: ws(10) },
  checkTitle: { ...TYPO.bodyStrong, color: COLORS.warning.strong },
  checkText: { ...TYPO.caption, color: COLORS.warning.text, marginTop: hs(2) },
});

export default EmergencyScreen;
