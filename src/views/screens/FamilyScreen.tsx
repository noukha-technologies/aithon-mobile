import React, { useState } from 'react';
import { Linking, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Toast from 'react-native-toast-message';
import { FileText } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppInput from '@components/AppInput';
import AppText from '@components/AppText';
import { Card, Empty, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { getErrorMessage, isIndianMobile } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { ageOf, formatDate, formatMade, formatTime } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { summaryParts } from './EmergencyScreen';

type How = 'whatsapp' | 'qr';

// F3-3 Share + family: send the summary or show a QR, list family, log every share.
// ponytail: sends the summary as text + a link to the originals; a real PDF needs a PDF generator module.
const FamilyScreen = () => {
  const { patient, session, records, family, shareLog, isOwner, refresh, logShare } = useCare();
  const [how, setHow] = useState<How>('whatsapp');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [adding, setAdding] = useState(false);
  const [member, setMember] = useState({ phone: '', relation: '', city: '' });
  const [phoneError, setPhoneError] = useState<string>();
  const [savingMember, setSavingMember] = useState(false);

  const madeAt = new Date();
  const { categories, prescription, discharge } = summaryParts(records);
  const sources = records.filter((r) => r.type !== 'bill').length;
  const fileName = `${(patient?.name ?? 'patient').split(' ')[0]}_summary`;

  const summaryText = (url: string) =>
    [
      `EMERGENCY SUMMARY · ${patient?.name}${ageOf(patient?.dob) != null ? ` · ${ageOf(patient?.dob)}` : ''}${patient?.bloodGroup ? ` · ${patient.bloodGroup}` : ''}`,
      `Allergy: ${patient?.allergies.length ? patient.allergies.join(', ') : 'none recorded'}`,
      patient?.knownConditions.length ? `Known conditions: ${patient.knownConditions.join(', ')}` : null,
      prescription ? `Latest prescription: ${formatDate(prescription.date)} · ${prescription.hospital}` : null,
      discharge ? `Last discharge: ${formatDate(discharge.date)} · ${discharge.hospital}` : null,
      categories.length ? `Records: ${categories.map((c) => `${c.name} ${c.count}`).join(', ')}` : null,
      `Original documents: ${url}`,
      `Made ${formatMade(madeAt)} by family · may be out of date. Not a diagnosis.`,
    ]
      .filter(Boolean)
      .join('\n');

  const send = async () => {
    if (!session) return;
    setSending(true);
    try {
      const link = await careService.createShare(session.id, 24);
      if (how === 'qr') {
        setQrUrl(link.url);
        logShare('qr_shown');
      } else {
        const message = summaryText(link.url);
        const wa = `whatsapp://send?text=${encodeURIComponent(message)}`;
        if (await Linking.canOpenURL(wa).catch(() => false)) await Linking.openURL(wa);
        else await Share.share({ message });
        logShare('whatsapp_sent');
      }
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Could not share') });
    } finally {
      setSending(false);
    }
  };

  // The helper must already have signed up with this phone number; the backend says so if not.
  const addMember = async () => {
    if (!patient) return;
    if (!isIndianMobile(member.phone)) return setPhoneError('Enter a valid 10 digit mobile number');
    setSavingMember(true);
    try {
      await careService.addFamilyMember(patient.id, {
        phone: member.phone.trim(),
        relation: member.relation.trim() || undefined,
        city: member.city.trim() || undefined,
      });
      setMember({ phone: '', relation: '', city: '' });
      setAdding(false);
      await refresh();
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Could not add family member') });
    } finally {
      setSavingMember(false);
    }
  };

  const Option = ({ value, label, disabled }: { value?: How; label: string; disabled?: boolean }) => {
    const selected = !disabled && how === value;
    return (
      <TouchableOpacity
        style={[styles.option, selected && styles.optionSelected, disabled && styles.optionDisabled]}
        disabled={disabled}
        onPress={() => value && setHow(value)}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
      >
        <View style={[styles.radio, selected && styles.radioOn]}>{selected && <View style={styles.radioDot} />}</View>
        <AppText size={FONT_SIZES.sm} variant={disabled ? 'secondary' : 'primary'}>
          {label}
        </AppText>
      </TouchableOpacity>
    );
  };

  return (
    <Screen title="Share summary">
      <Option value="whatsapp" label="Summary via WhatsApp" />
      <Option value="qr" label="Show QR on this phone" />
      <Option label="24-hour link · simulated" disabled />

      {qrUrl && how === 'qr' ? (
        <Card style={styles.center}>
          <QRCode value={qrUrl} size={200} />
          <AppText variant="secondary" size={FONT_SIZES.xs}>
            Doctor scans to open the summary and original documents (24 hours)
          </AppText>
          <AppButton label="Done" variant="ghost" size="sm" onPress={() => setQrUrl(null)} />
        </Card>
      ) : (
        <View style={styles.file}>
          <View style={styles.fileIcon}>
            <FileText size={22} color={COLORS.text.secondary} />
          </View>
          <View style={styles.flex}>
            <AppText bold size={FONT_SIZES.sm}>
              {fileName}
            </AppText>
            <AppText variant="secondary" size={FONT_SIZES.xs}>
              1 page + {sources} source doc{sources === 1 ? '' : 's'}
            </AppText>
            <AppText variant="secondary" size={FONT_SIZES.xs}>
              Footer: made {formatMade(madeAt)} · may be out of date
            </AppText>
          </View>
        </View>
      )}
      <AppButton label="Send" onPress={send} loading={sending} disabled={!session} fullWidth />

      <SectionTitle>Family</SectionTitle>
      {family.map((f) => (
        <View key={f.userId} style={styles.member}>
          <AppText size={FONT_SIZES.sm} style={styles.flex}>
            {[`${f.name ?? f.phone}${f.isYou ? ' (you)' : ''}`, f.relation, f.city].filter(Boolean).join(' · ')}
          </AppText>
          <View style={[styles.role, f.role === 'owner' && styles.roleOwner]}>
            <AppText size={FONT_SIZES.xs} variant={f.role === 'owner' ? 'white' : 'primary'}>
              {f.role === 'owner' ? 'Owner' : 'Helper'}
            </AppText>
          </View>
        </View>
      ))}
      {/* Only the owner manages family. */}
      {isOwner &&
        (adding ? (
          <Card>
            <AppInput
              label="Mobile number"
              placeholder="Their app login number"
              value={member.phone}
              onChangeText={(phone) => { setMember((m) => ({ ...m, phone })); setPhoneError(undefined); }}
              keyboardType="phone-pad"
              maxLength={14}
              error={phoneError}
            />
            <AppInput
              label="Relation to patient"
              placeholder="e.g. wife"
              value={member.relation}
              onChangeText={(relation) => setMember((m) => ({ ...m, relation }))}
            />
            <AppInput label="City" placeholder="e.g. Coimbatore" value={member.city} onChangeText={(city) => setMember((m) => ({ ...m, city }))} />
            <AppButton label="Add helper" onPress={addMember} loading={savingMember} disabled={savingMember} fullWidth />
          </Card>
        ) : (
          <AppButton label="+ Add family member" variant="ghost" size="sm" onPress={() => setAdding(true)} />
        ))}

      <SectionTitle>Sharing history</SectionTitle>
      {shareLog.length === 0 && <Empty text="Nothing shared yet." />}
      {shareLog.map((e) => (
        <View key={e.id} style={styles.member}>
          <AppText size={FONT_SIZES.sm} style={styles.flex}>
            {e.text}
          </AppText>
          <AppText variant="secondary" size={FONT_SIZES.xs}>
            {formatTime(e.at)}
          </AppText>
        </View>
      ))}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
  },
  optionSelected: { borderColor: COLORS.primary, borderWidth: 1.5 },
  optionDisabled: { borderStyle: 'dashed' },
  radio: {
    width: 18,
    height: 18,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.text.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: COLORS.primary },
  radioDot: { width: 10, height: 10, borderRadius: RADIUS.full, backgroundColor: COLORS.primary },
  file: {
    flexDirection: 'row',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
  },
  fileIcon: {
    width: 40,
    height: 52,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  role: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  roleOwner: { backgroundColor: COLORS.primary },
});

export default FamilyScreen;
