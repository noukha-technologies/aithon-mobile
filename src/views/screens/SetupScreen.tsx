import React, { useState } from 'react';
import Toast from 'react-native-toast-message';
import AppInput from '@components/AppInput';
import AppButton from '@components/AppButton';
import AppDatePicker from '@components/AppDatePicker';
import AppText from '@components/AppText';
import { StyleSheet } from 'react-native';
import { Card, Chip, Chips, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { Sex } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { splitList } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { useAppNavigation } from '@navigation/types';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Patient profile. Allergies and conditions shown everywhere come from here (the family fills them in).
const SetupScreen = () => {
  const { patient, session, refresh } = useCare();
  const nav = useAppNavigation();
  const [name, setName] = useState(patient?.name ?? '');
  const [dob, setDob] = useState<Date | null>(patient?.dob ? new Date(patient.dob) : null);
  const [sex, setSex] = useState<Sex>(patient?.sex ?? 'unknown');
  const [blood, setBlood] = useState<string | null>(patient?.bloodGroup ?? null);
  const [relation, setRelation] = useState(patient?.relation ?? '');
  const [conditions, setConditions] = useState(patient?.knownConditions.join(', ') ?? '');
  const [allergies, setAllergies] = useState(patient?.allergies.join(', ') ?? '');
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return setError('Enter the patient name');
    setSaving(true);
    try {
      const allergyList = splitList(allergies);
      const body = {
        name: name.trim(),
        dob: dob?.toISOString(),
        sex,
        relation: relation.trim() || undefined,
        knownConditions: splitList(conditions),
        allergies: allergyList,
        noKnownAllergies: allergyList.length === 0,
        bloodGroup: blood,
      };
      const p = patient ? await careService.updatePatient(patient.id, body) : await careService.createPatient(body);
      // Records are filed under one backend session per patient; the caregiver never sees it.
      if (!session) await careService.createSession({ patientId: p.id, specialty: 'general' });
      await refresh();
      if (nav.canGoBack()) nav.goBack();
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Could not save') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      title={patient ? 'Patient profile' : 'Set up care profile'}
      subtitle="Allergies and conditions here are shown on the Emergency summary."
      onBack={nav.canGoBack() ? nav.goBack : undefined}
      footer={<AppButton label="Save and continue" onPress={save} loading={saving} fullWidth />}
    >
      <SectionTitle>Patient</SectionTitle>
      <Card>
      <AppInput label="Name" placeholder="e.g. Raghavan S" value={name} onChangeText={setName} error={error} />
      <AppDatePicker label="Date of birth" mode="date" value={dob} onChange={setDob} maximumDate={new Date()} />
      <AppText style={styles.label}>
        Sex
      </AppText>
      <Chips>
        {(['male', 'female', 'other'] as Sex[]).map((s) => (
          <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} selected={sex === s} onPress={() => setSex(s)} />
        ))}
      </Chips>
      <AppText style={styles.label}>
        Blood group
      </AppText>
      <Chips>
        {BLOOD_GROUPS.map((b) => (
          <Chip key={b} label={b} selected={blood === b} onPress={() => setBlood(blood === b ? null : b)} />
        ))}
      </Chips>
      </Card>
      <Card>
      <AppInput label="You are the patient's" placeholder="e.g. daughter" value={relation} onChangeText={setRelation} />
      <AppInput
        label="Known conditions (comma separated)"
        placeholder="e.g. Stroke · Mar 2025, Hypertension"
        value={conditions}
        onChangeText={setConditions}
      />
      <AppInput
        label="Allergies (comma separated, leave empty if none)"
        placeholder="e.g. Penicillin"
        value={allergies}
        onChangeText={setAllergies}
      />
      </Card>
    </Screen>
  );
};

const styles = StyleSheet.create({
  label: { ...TYPO.label, color: COLORS.text.primary },
});

export default SetupScreen;
