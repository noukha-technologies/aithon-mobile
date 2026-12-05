import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Linking, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Toast from 'react-native-toast-message';
import { FileText, Link, LucideIcon, MessageCircle, QrCode } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppInput from '@components/AppInput';
import AppText from '@components/AppText';
import { Card, Empty, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { FamilyMember, ShareEvent } from '@api/care/care.types';
import PhoneNumberInput, { PhoneNumberValue } from '@components/PhoneNumberInput';
import { ageOf, formatDate, formatMade, formatTime } from '@utils/care.format';
import { isIndianMobile, toE164 } from '@utils/phone';
import { COLORS } from '@config/colors.config';
import { FONTS } from '@config/fonts.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms, ws } from '@config/measurements.config';
import { summaryParts } from './EmergencyScreen';

type How = 'whatsapp' | 'qr';

const EMPTY_MEMBER = {
  phone: { countryCode: '+91', number: '' } as PhoneNumberValue,
  relation: '',
  city: '',
};

// F3-3 Share + family: send the summary or show a QR, list family, log every share (all stored on the server).
// ponytail: sends the summary as text + a link to the originals; a real PDF needs a PDF generator module.
const FamilyScreen = () => {
  const { patient, session, records, isOwner, logShare } = useCare();
  const [how, setHow] = useState<How>('whatsapp');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [events, setEvents] = useState<ShareEvent[]>([]);
  const [adding, setAdding] = useState(false);
  const [member, setMember] = useState(EMPTY_MEMBER);
  const [memberError, setMemberError] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!patient) return;
    const [f, e] = await Promise.all([
      careService.listFamily(patient.id).catch(() => [] as FamilyMember[]),
      careService.listShareLog(patient.id).catch(() => [] as ShareEvent[]),
    ]);
    setFamily(f);
    setEvents(e);
  }, [patient]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const madeAt = new Date();
  const { categories, prescription, discharge } = summaryParts(records);
  const sources = records.filter((r) => r.type !== 'bill').length;
  const fileName = `${(patient?.name ?? 'patient').split(' ')[0]}_summary`;

  const summaryText = (url: string) =>
    [
      `EMERGENCY SUMMARY · ${patient?.name}${ageOf(patient?.dob) != null ? ` · ${ageOf(patient?.dob)}` : ''}${
        patient?.bloodGroup ? ` · ${patient.bloodGroup}` : ''
      }`,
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
      setTimeout(load, 500); // pick up the new log entries
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: getErrorMessage(e, 'Could not share'),
      });
    } finally {
      setSending(false);
    }
  };

  // Helpers are added by mobile number and must have signed up already.
  const addMember = async () => {
    if (!patient) return;
    if (!isIndianMobile(member.phone.number)) return setMemberError('Enter a 10 digit mobile number');
    setBusy('add');
    try {
      await careService.addFamilyMember(patient.id, {
        phone: toE164(member.phone),
        relation: member.relation.trim() || undefined,
        city: member.city.trim() || undefined,
      });
      setMember(EMPTY_MEMBER);
      setAdding(false);
      load();
    } catch (e: any) {
      setMemberError(
        e?.response?.status === 404 ? 'No account with this number. Ask them to sign up in the app first.' : getErrorMessage(e, 'Could not add'),
      );
    } finally {
      setBusy(null);
    }
  };

  const removeMember = async (m: FamilyMember) => {
    if (!patient) return;
    setBusy(m.userId);
    try {
      await careService.removeFamilyMember(patient.id, m.userId);
      load();
    } catch (e) {
      Toast.show({
        type: 'error',
        text1: getErrorMessage(e, 'Could not remove'),
      });
    } finally {
      setBusy(null);
    }
  };

  const Option = ({ value, label, disabled, Icon }: { value?: How; label: string; disabled?: boolean; Icon: LucideIcon }) => {
    const selected = !disabled && how === value;
    return (
      <TouchableOpacity
        style={[styles.option, selected && styles.optionSelected, disabled && styles.optionDisabled]}
        disabled={disabled}
        onPress={() => value && setHow(value)}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
      >
        <Icon size={ms(20)} color={selected ? COLORS.primary : disabled ? COLORS.text.muted : COLORS.text.secondary} />
        <AppText style={[styles.optionLabel, selected && styles.optionLabelOn, disabled && styles.muted]}>{label}</AppText>
        <View style={[styles.radio, selected && styles.radioOn, disabled && styles.radioOff]}>{selected && <View style={styles.radioDot} />}</View>
      </TouchableOpacity>
    );
  };

  return (
    <Screen title="Share summary">
      <Option value="whatsapp" label="Summary via WhatsApp" Icon={MessageCircle} />
      <Option value="qr" label="Show QR on this phone" Icon={QrCode} />
      <Option label="24-hour link · simulated" disabled Icon={Link} />

      {qrUrl && how === 'qr' ? (
        <Card style={styles.center}>
          <QRCode value={qrUrl} size={200} />
          <AppText style={[styles.caption, styles.textCenter]}>Doctor scans to open the summary and original documents (24 hours)</AppText>
          <AppButton label="Done" variant="ghost" size="sm" onPress={() => setQrUrl(null)} />
        </Card>
      ) : (
        <View style={styles.file}>
          <View style={styles.fileIcon}>
            <FileText size={ms(18)} color={COLORS.primary} />
          </View>
          <View style={styles.flex}>
            <AppText style={styles.title}>{fileName}</AppText>
            <AppText style={styles.small}>
              1 page + {sources} source doc{sources === 1 ? '' : 's'}
            </AppText>
            <AppText style={styles.small}>Footer: made {formatMade(madeAt)} · may be out of date</AppText>
          </View>
        </View>
      )}
      <AppButton label="Send" onPress={send} loading={sending} disabled={!session} fullWidth />

      <SectionTitle>Family</SectionTitle>
      <Card style={styles.list}>
        {family.map((f) => {
          const owner = f.role === 'owner';
          return (
            <View key={f.userId} style={styles.member}>
              <View style={[styles.avatar, owner && styles.avatarOwner]}>
                <AppText style={[styles.avatarText, owner && styles.avatarTextOwner]}>{initials(f.name)}</AppText>
              </View>
              <View style={styles.flex}>
                <AppText style={styles.title}>{f.isYou ? `${f.name} (you)` : f.name}</AppText>
                {!!(f.relation || f.city) && <AppText style={styles.caption}>{[f.relation, f.city].filter(Boolean).join(' · ')}</AppText>}
              </View>
              {isOwner && f.role === 'helper' && (
                <AppButton
                  label="Remove"
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  style={styles.removeBtn}
                  loading={busy === f.userId}
                  onPress={() => removeMember(f)}
                />
              )}
              <View style={[styles.role, owner && styles.roleOwner]}>
                <AppText style={[styles.roleText, owner && styles.roleTextOwner]}>{owner ? 'Owner' : 'Helper'}</AppText>
              </View>
            </View>
          );
        })}
        {/* Only the owner manages family. */}
        {isOwner && !adding && (
          <AppButton label="+ Add family member" variant="ghost" size="sm" style={styles.addBtn} onPress={() => setAdding(true)} />
        )}
      </Card>
      {isOwner && adding && (
        <Card>
          <PhoneNumberInput
            label="Their mobile number"
            value={member.phone}
            onChange={(phone) => {
              setMember((m) => ({ ...m, phone }));
              setMemberError(undefined);
            }}
            error={memberError}
          />
          <AppInput
            label="Relation to patient"
            placeholder="e.g. wife"
            value={member.relation}
            onChangeText={(relation) => setMember((m) => ({ ...m, relation }))}
          />
          <AppInput label="City" placeholder="e.g. Coimbatore" value={member.city} onChangeText={(city) => setMember((m) => ({ ...m, city }))} />
          <AppButton label="Add helper" onPress={addMember} loading={busy === 'add'} fullWidth />
        </Card>
      )}

      <SectionTitle>Sharing history</SectionTitle>
      <Card style={styles.list}>
        {events.length === 0 && <Empty text="Nothing shared yet." />}
        {events.map((e) => (
          <View key={e.id} style={styles.event}>
            <AppText style={[styles.eventText, styles.flex]}>{e.text}</AppText>
            <AppText style={styles.caption}>{formatTime(e.at)}</AppText>
          </View>
        ))}
      </Card>
    </Screen>
  );
};

// Avatar letters: "Priya" -> "PR", "Priya Raman" -> "PR".
const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.trim().slice(0, 2)).toUpperCase();
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  textCenter: { textAlign: 'center' },
  title: { ...TYPO.bodyStrong, color: COLORS.text.primary },
  caption: { ...TYPO.caption, color: COLORS.text.secondary },
  small: {
    ...TYPO.tab,
    fontFamily: FONTS.regular,
    color: COLORS.text.secondary,
    marginTop: hs(1),
  },
  muted: { color: COLORS.text.secondary },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ws(10),
    minHeight: hs(48),
    paddingHorizontal: ws(14),
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
  },
  optionSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: COLORS.primarySubtle,
  },
  optionDisabled: {
    borderStyle: 'dashed',
    borderColor: COLORS.borderStrong,
    backgroundColor: 'transparent',
  },
  optionLabel: { ...TYPO.body, flex: 1, color: COLORS.text.primary },
  optionLabelOn: { fontFamily: FONTS.semiBold },
  radio: {
    width: ms(18),
    height: ms(18),
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: COLORS.primary },
  radioOff: { backgroundColor: COLORS.surfaceMuted },
  radioDot: {
    width: ms(10),
    height: ms(10),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: ws(10),
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fileIcon: {
    width: ws(38),
    height: hs(48),
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { paddingVertical: 0, gap: 0 },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: hs(56),
    paddingVertical: ws(10),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  avatar: {
    width: ms(34),
    height: ms(34),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOwner: { backgroundColor: COLORS.primaryLight },
  avatarText: {
    ...TYPO.chip,
    fontFamily: FONTS.semiBold,
    color: COLORS.text.secondary,
  },
  avatarTextOwner: { color: COLORS.primaryDark },
  removeBtn: { paddingHorizontal: SPACING.sm },
  role: {
    paddingHorizontal: ws(10),
    paddingVertical: hs(3),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
  },
  roleOwner: { backgroundColor: COLORS.primary },
  roleText: { ...TYPO.chip, color: COLORS.primaryDark },
  roleTextOwner: { color: COLORS.white },
  addBtn: { justifyContent: 'flex-start', paddingHorizontal: 0 },
  event: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ws(10),
    minHeight: hs(44),
    paddingVertical: ws(10),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  eventText: { ...TYPO.caption, fontSize: ms(13), color: COLORS.text.primary },
});

export default FamilyScreen;
