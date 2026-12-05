import React, { useState } from 'react';
import Toast from 'react-native-toast-message';
import AppInput from '@components/AppInput';
import AppButton from '@components/AppButton';
import AppDatePicker from '@components/AppDatePicker';
import AppText from '@components/AppText';
import { Chip, Chips, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { Sex } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { splitList } from '@utils/care.format';
import { FONT_SIZES } from '@config/typography.config';
import { useAppNavigation } from '@navigation/types';

// First run: who is being cared for, and which specialist visit we are preparing for.
const SetupScreen = () => {
  const { patient, session, refresh } = useCare();
  const nav = useAppNavigation();
  const [name, setName] = useState(patient?.name ?? '');
  const [dob, setDob] = useState<Date | null>(patient?.dob ? new Date(patient.dob) : null);
  const [sex, setSex] = useState<Sex>(patient?.sex ?? 'unknown');
  const [relation, setRelation] = useState(patient?.relation ?? '');
  const [conditions, setConditions] = useState(patient?.knownConditions.join(', ') ?? '');
  const [allergies, setAllergies] = useState(patient?.allergies.join(', ') ?? '');
  const [doctorName, setDoctorName] = useState('');
  const [appointment, setAppointment] = useState<Date | null>(null);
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
      };
      const p = patient ? await careService.updatePatient(patient.id, body) : await careService.createPatient(body);
      if (!session) {
        await careService.createSession({
          patientId: p.id,
          specialty: 'cardiology',
          doctorName: doctorName.trim() || undefined,
          appointmentAt: appointment?.toISOString(),
        });
      }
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
      title="Set up care profile"
      subtitle="Used for the visit summary. You can change it later."
      footer={<AppButton label="Save and continue" onPress={save} loading={saving} fullWidth />}
    >
      <SectionTitle>Patient</SectionTitle>
      <AppInput label="Name" placeholder="e.g. Raghavan S" value={name} onChangeText={setName} error={error} />
      <AppDatePicker label="Date of birth" mode="date" value={dob} onChange={setDob} maximumDate={new Date()} />
      <AppText variant="secondary" size={FONT_SIZES.sm}>
        Sex
      </AppText>
      <Chips>
        {(['male', 'female', 'other'] as Sex[]).map((s) => (
          <Chip key={s} label={s[0].toUpperCase() + s.slice(1)} selected={sex === s} onPress={() => setSex(s)} />
        ))}
      </Chips>
      <AppInput label="Your relation" placeholder="e.g. father" value={relation} onChangeText={setRelation} />
      <AppInput
        label="Known conditions (comma separated)"
        placeholder="e.g. Stroke, Hypertension"
        value={conditions}
        onChangeText={setConditions}
      />
      <AppInput
        label="Allergies (comma separated, leave empty if none)"
        placeholder="e.g. Penicillin"
        value={allergies}
        onChangeText={setAllergies}
      />

      {!session && (
        <>
      <SectionTitle>Upcoming visit · Cardiology</SectionTitle>
      <AppInput label="Doctor (optional)" placeholder="e.g. Dr. Meena" value={doctorName} onChangeText={setDoctorName} />
      <AppDatePicker
        label="Appointment (optional)"
        mode="datetime"
        value={appointment}
        onChange={setAppointment}
        minimumDate={new Date()}
      />
        </>
      )}
    </Screen>
  );
};

export default SetupScreen;
