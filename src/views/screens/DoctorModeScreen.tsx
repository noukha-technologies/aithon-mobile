import React, { useEffect, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppText from '@components/AppText';
import { Empty, ListRow, Screen, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import careService from '@api/care/care.service';
import { FamilyMember } from '@api/care/care.types';
import { useAppSelector } from '@redux/hooks';
import { selectUser } from '@redux/slices/auth/auth.selector';
import { RootStackParamList } from '@navigation/types';
import { formatMonth, patientLine } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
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
    if (patient) careService.listFamily(patient.id).then((f) => setOwner(f.find((m) => m.role === 'owner') ?? null)).catch(() => {});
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
          <AppText bold>Hold to exit Doctor Mode</AppText>
        </TouchableOpacity>
      }
    >
      <View style={styles.banner}>
        <AppText variant="white" bold size={FONT_SIZES.xs}>
          DOCTOR MODE · read-only
        </AppText>
        <AppText variant="white" bold size={FONT_SIZES.xs}>
          Shown by {shownBy}
        </AppText>
      </View>
      {patient && (
        <View>
          <AppText bold size={FONT_SIZES.xxl}>
            {patient.name}
          </AppText>
          <AppText variant="secondary">{patientLine(patient, patient.bloodGroup, 'Blood ')}</AppText>
        </View>
      )}
      <View style={styles.allergy}>
        <AppText bold size={FONT_SIZES.lg}>
          {patient?.allergies.length ? `Allergy: ${patient.allergies.join(', ')}` : 'No known allergies recorded'}
        </AppText>
      </View>
      {!!patient?.knownConditions.length && (
        <AppText variant="secondary">Known: {patient.knownConditions.join(' · ')}</AppText>
      )}

      <SectionTitle caps>Quick open</SectionTitle>
      {prescription && (
        <ListRow
          title={`Latest prescription · ${formatMonth(prescription.date)}`}
          onPress={() => navigation.navigate('Record', { recordId: prescription.id, readOnly: true })}
        />
      )}
      {discharge && (
        <ListRow
          title={`Last discharge · ${formatMonth(discharge.date)}`}
          onPress={() => navigation.navigate('Record', { recordId: discharge.id, readOnly: true })}
        />
      )}
      {!prescription && !discharge && <Empty text="No prescription or discharge saved." />}

      <SectionTitle caps>Records by category</SectionTitle>
      {categories.map((c) => (
        <ListRow
          key={c.name}
          title={`${c.name} · ${c.count}`}
          onPress={() => navigation.navigate('Folder', { category: c.name, readOnly: true })}
        />
      ))}

      <AppText variant="secondary" size={FONT_SIZES.xs}>
        Tap to view the original photos or PDF.
        {owner ? ` Caregiver contact: ${owner.name}${owner.relation ? ` (${owner.relation})` : ''}, ${owner.phone}.` : ''}
      </AppText>
    </Screen>
  );
};

const styles = StyleSheet.create({
  banner: {
    marginTop: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
  },
  allergy: { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: RADIUS.md, padding: SPACING.md },
  exit: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.lg,
  },
});

export default DoctorModeScreen;
