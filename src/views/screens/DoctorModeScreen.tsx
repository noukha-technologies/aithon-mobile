import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppText from '@components/AppText';
import { ChevronRight, Lock, TriangleExclamationPoint } from 'lucide-react-native';
import { Card, Empty, Screen, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import careService from '@api/care/care.service';
import { FamilyMember } from '@api/care/care.types';
import { useAppSelector } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { RootStackParamList } from '@navigation/types';
import { formatMonth, patientLine } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONTS } from '@config/fonts.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms, ws } from '@config/measurements.config';
import { summaryParts } from './EmergencyScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'DoctorMode'>;

// F2-3 Doctor Mode: read-only, large text, hold to exit.
// ponytail: "screen stays awake" needs a keep-awake native module; not added yet.
const DoctorModeScreen = ({ navigation }: Props) => {
  const { patient, records, logShare } = useCare();
  const user = useAppSelector(selectUser);
  const shownBy = user?.name?.split(' ')[0] ?? 'family';
  const [owner, setOwner] = useState<FamilyMember | null>(null);
  const { categories, prescription, discharge } = summaryParts(records);

  useEffect(() => {
    logShare('doctor_mode_opened');
  }, [logShare]);
  useEffect(() => {
    if (patient)
      careService
        .listFamily(patient.id)
        .then((f) => setOwner(f.find((m) => m.role === 'owner') ?? null))
        .catch(() => {});
  }, [patient]);

  return (
    <Screen
      footer={
        <TouchableOpacity
          style={styles.exit}
          onLongPress={navigation.goBack}
          delayLongPress={800}
          accessibilityRole="button"
          accessibilityHint="Press and hold to exit"
        >
          <AppText style={styles.exitText}>Hold to exit Doctor Mode</AppText>
        </TouchableOpacity>
      }
    >
      <View style={styles.banner}>
        <View style={styles.bannerLeft}>
          <Lock size={ms(15)} color={COLORS.white} />
          <AppText style={styles.bannerText}>DOCTOR MODE · read-only</AppText>
        </View>
        <AppText style={styles.bannerBy}>Shown by {shownBy}</AppText>
      </View>
      {patient && (
        <View>
          <AppText style={styles.name}>{patient.name}</AppText>
          <AppText style={styles.lead}>{patientLine(patient, patient.bloodGroup, 'Blood ')}</AppText>
        </View>
      )}
      <View style={styles.allergy}>
        <TriangleExclamationPoint size={ms(26)} color={COLORS.danger.text} />
        <AppText style={styles.allergyText}>
          {patient?.allergies.length ? `Allergy: ${patient.allergies.join(', ')}` : 'No known allergies recorded'}
        </AppText>
      </View>
      {!!patient?.knownConditions.length && <AppText style={styles.known}>Known: {patient.knownConditions.join(' · ')}</AppText>}

      <SectionTitle caps>Quick open</SectionTitle>
      <Card style={styles.list}>
        {prescription && (
          <BigRow
            title={`Latest prescription · ${formatMonth(prescription.date)}`}
            onPress={() =>
              navigation.navigate('Record', {
                recordId: prescription.id,
                readOnly: true,
              })
            }
          />
        )}
        {discharge && (
          <BigRow
            title={`Last discharge · ${formatMonth(discharge.date)}`}
            onPress={() =>
              navigation.navigate('Record', {
                recordId: discharge.id,
                readOnly: true,
              })
            }
          />
        )}
        {!prescription && !discharge && <Empty text="No prescription or discharge saved." />}
      </Card>

      <SectionTitle caps>Records by category</SectionTitle>
      {!!categories.length && (
        <Card style={styles.list}>
          {categories.map((c) => (
            <BigRow
              key={c.name}
              title={`${c.name} · ${c.count}`}
              onPress={() =>
                navigation.navigate('Folder', {
                  category: c.name,
                  readOnly: true,
                })
              }
            />
          ))}
        </Card>
      )}

      <AppText style={styles.hint}>
        Tap to view the original photos or PDF.
        {owner ? ` Caregiver contact: ${owner.name}${owner.relation ? ` (${owner.relation})` : ''}, ${owner.phone}.` : ''}
      </AppText>
    </Screen>
  );
};

// A list row in clinician-size type (17) so it reads at arm's length.
const BigRow = ({ title, onPress }: { title: string; onPress: () => void }) => (
  <TouchableOpacity style={styles.row} onPress={onPress} accessibilityRole="button">
    <AppText style={styles.rowTitle}>{title}</AppText>
    <ChevronRight size={ms(20)} color={COLORS.text.muted} />
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  // Full-bleed dark bar: cancels the Screen gutter and top padding.
  banner: {
    marginHorizontal: -SPACING.lg,
    marginTop: -SPACING.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: ws(6) },
  bannerText: { ...TYPO.chip, fontFamily: FONTS.semiBold, color: COLORS.white },
  bannerBy: { ...TYPO.chip, color: COLORS.primaryLight },
  name: { ...TYPO.display, fontSize: ms(28), color: COLORS.text.primary },
  lead: {
    ...TYPO.body,
    fontSize: ms(16),
    color: COLORS.text.secondary,
    marginTop: hs(2),
  },
  allergy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.danger.surface,
    borderWidth: 1.5,
    borderColor: COLORS.danger.border,
    borderRadius: RADIUS.lg,
    padding: ws(14),
  },
  allergyText: {
    ...TYPO.pageTitle,
    fontFamily: FONTS.bold,
    flex: 1,
    color: COLORS.danger.strong,
  },
  known: { ...TYPO.body, fontSize: ms(15), color: COLORS.text.secondary },
  list: { paddingVertical: 0, gap: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    minHeight: hs(52),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  rowTitle: {
    ...TYPO.label,
    fontSize: ms(17),
    flex: 1,
    color: COLORS.text.primary,
  },
  hint: { ...TYPO.caption, fontSize: ms(13), color: COLORS.text.secondary },
  exit: {
    minHeight: hs(50),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.lg,
  },
  exitText: { ...TYPO.button, color: COLORS.primary },
});

export default DoctorModeScreen;
