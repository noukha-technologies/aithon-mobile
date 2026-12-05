import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, PermissionsAndroid, Platform, Pressable, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import Sound from 'react-native-nitro-sound';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mic, Play, Volume2, X } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { DocThumb, Segmented } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import voiceService, { isVoiceServiceReady, VoiceAnswer } from '@api/voice/voice.service';
import { RootStackParamList } from '@navigation/types';
import { CareRecord, CATEGORIES, formatDate, TYPE_LABELS } from '@utils/care.format';
import { RecordType } from '@utils/recordStore';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

type Props = NativeStackScreenProps<RootStackParamList, 'Voice'>;
type Lang = 'ta' | 'en';

// Spoken words → record type / category. Tamil words caregivers are likely to say (open question 4 in the review).
const TYPE_WORDS: [RegExp, RecordType][] = [
  [/prescription|medicine|tablet|மருந்து|சீட்டு/i, 'prescription'],
  [/discharge|டிஸ்சார்ஜ்/i, 'discharge'],
  [/bill|பில்|கட்டணம்/i, 'bill'],
  [/scan|x-?ray|mri|ct|ஸ்கேன்|எக்ஸ்/i, 'scan'],
  [/test|report|lab|blood|சோதனை|ரிப்போர்ட்/i, 'test'],
];
const CATEGORY_WORDS: [RegExp, string][] = [
  [/heart|cardiac|இதய/i, 'Heart'],
  [/brain|nerve|neuro|stroke|மூளை|நரம்பு/i, 'Brain & Nerves'],
  [/lung|breath|நுரையீரல்/i, 'Lungs'],
  [/bone|joint|knee|எலும்பு|மூட்டு/i, 'Bones & Joints'],
  [/kidney|சிறுநீரக/i, 'Kidney'],
  [/sugar|diabet|சர்க்கரை/i, 'Diabetes'],
  [/blood|இரத்த/i, 'Blood tests'],
];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Matches hospital, doctor, category, type and date; ties go to the newest record.
const findRecords = (records: CareRecord[], query: string) => {
  const q = query.toLowerCase();
  const type = TYPE_WORDS.find(([re]) => re.test(q))?.[1];
  const category = CATEGORY_WORDS.find(([re]) => re.test(q))?.[1] ?? CATEGORIES.find((c) => q.includes(c.toLowerCase()));
  const month = MONTHS.findIndex((m) => q.includes(m));
  const year = q.match(/20\d\d/)?.[0];
  const scored = records
    .map((r) => {
      let score = 0;
      if (type && r.type === type) score += 3;
      if (category && r.category === category) score += 2;
      if (q.includes(r.hospital.toLowerCase())) score += 3;
      if (r.doctor && q.includes(r.doctor.toLowerCase().replace(/^dr\.?\s*/, ''))) score += 3;
      const d = r.date ? new Date(r.date) : null;
      if (d && month >= 0 && d.getMonth() === month) score += 2;
      if (d && year && d.getFullYear() === Number(year)) score += 2;
      if (r.note && q.split(/\s+/).some((w) => w.length > 3 && r.note!.toLowerCase().includes(w))) score += 1;
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const top = scored[0]?.score ?? 0;
  // "Hospital B bills" → every bill there; "latest prescription" → the newest one.
  const best = scored.filter((x) => x.score === top).map((x) => x.r);
  return type === 'bill' ? best : best.slice(0, 1);
};

// F4-2 Voice agent: Tamil / English; matches hospital, doctor, category, date; reads the result aloud.
// Hold to speak records audio and sends it to the AI voice service (src/api/voice). Until VOICE_API_URL is set
// the recording still works (and can be played back) and search falls back to typing / the keyboard mic.
const VoiceScreen = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const { records, session } = useCare();
  const [lang, setLang] = useState<Lang>('en');
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const [clip, setClip] = useState<{ path: string; secs: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [reply, setReply] = useState<VoiceAnswer | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const input = useRef<React.ElementRef<typeof TextInput>>(null);
  const starting = useRef<Promise<boolean> | null>(null);
  const results = asked ? findRecords(records, asked) : [];
  const ta = lang === 'ta';

  // Stop anything still running when the screen closes.
  useEffect(
    () => () => {
      Sound.stopRecorder().catch(() => {});
      Sound.stopPlayer().catch(() => {});
      Sound.removeRecordBackListener();
    },
    [],
  );

  const micAllowed = async () => {
    if (Platform.OS !== 'android') return true; // iOS asks on first use (NSMicrophoneUsageDescription)
    const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  };

  const startRecording = () => {
    setNotice(null);
    starting.current = (async () => {
      if (!(await micAllowed())) {
        setNotice(ta ? 'மைக் அனுமதி தேவை' : 'Microphone permission is needed to speak.');
        return false;
      }
      await Sound.stopPlayer().catch(() => {});
      setSecs(0);
      Sound.addRecordBackListener((e) => setSecs(e.currentPosition / 1000));
      await Sound.startRecorder();
      setRecording(true);
      return true;
    })().catch(() => {
      setNotice('Could not start recording.');
      return false;
    });
  };

  const stopRecording = async () => {
    if (!(await starting.current)) return;
    starting.current = null;
    const path = await Sound.stopRecorder();
    Sound.removeRecordBackListener();
    setRecording(false);
    if (secs < 0.7) {
      setNotice(ta ? 'பேசும்போது பொத்தானை அழுத்திப் பிடிக்கவும்' : 'Hold the button while you speak.');
      return;
    }
    setClip({ path, secs });
    if (!isVoiceServiceReady) {
      setNotice(
        ta
          ? 'குரல் சேவை இன்னும் இணைக்கப்படவில்லை. இப்போதைக்கு தட்டச்சு செய்யவும் அல்லது கீபோர்டு மைக்கைப் பயன்படுத்தவும்.'
          : 'Voice service is not connected yet. Your recording works; for now, type or use the keyboard mic.',
      );
      return;
    }
    setSending(true);
    try {
      const answer = await voiceService.ask(path, lang, session?.id);
      setAsked(answer.transcript?.trim() ?? '');
      setReply(answer);
      if (answer.replyAudioUrl) await Sound.startPlayer(answer.replyAudioUrl);
    } catch {
      setNotice(ta ? 'புரியவில்லை, மீண்டும் முயற்சிக்கவும்' : 'Could not understand that. Try again or type it.');
    } finally {
      setSending(false);
    }
  };

  const submitTyped = () => {
    setAsked(text.trim());
    setReply(null);
    setText('');
  };

  const micLabel = recording
    ? `${ta ? 'கேட்கிறது' : 'Listening'}… ${Sound.mmss(Math.floor(secs))}`
    : sending
    ? ta
      ? 'தேடுகிறது…'
      : 'Finding…'
    : ta
    ? 'பேச அழுத்திப் பிடிக்கவும்'
    : 'Hold to speak';

  return (
    <View style={[styles.screen, { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.lg }]}>
      <View style={styles.top}>
        <TouchableOpacity onPress={navigation.goBack} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
          <X size={24} color={COLORS.text.primary} />
        </TouchableOpacity>
        <View style={styles.lang}>
          <Segmented
            options={[
              { value: 'ta', label: 'தமிழ்' },
              { value: 'en', label: 'English' },
            ]}
            value={lang}
            onChange={setLang}
          />
        </View>
      </View>

      <AppText bold size={FONT_SIZES.xl}>
        {ta ? 'பதிவைக் கேளுங்கள்' : 'Ask for a record'}
      </AppText>
      <AppText variant="secondary" size={FONT_SIZES.sm}>
        {ta
          ? 'உதாரணம்: “கடைசி டிஸ்சார்ஜ்” · “புதிய மருந்து சீட்டு” · “Hospital B பில்”'
          : 'Try: “Last discharge summary” · “Latest prescription” · “Hospital B bills”'}
      </AppText>

      {!!asked && (
        <View style={styles.bubble}>
          <AppText size={FONT_SIZES.sm}>{asked}</AppText>
        </View>
      )}

      {!!asked && (
        <View style={styles.result}>
          <AppText variant="secondary" size={FONT_SIZES.xs}>
            {results.length
              ? `Found ${results.length} record${results.length > 1 ? 's' : ''}`
              : 'No matching record. Try the hospital, doctor or type.'}
          </AppText>
          {results.map((r) => (
            <View key={r.id} style={styles.match}>
              <View style={styles.matchRow}>
                <DocThumb doc={r.files[0]} size={48} />
                <View style={styles.flex}>
                  <AppText bold>
                    {r.category} · {TYPE_LABELS[r.type]}
                  </AppText>
                  <AppText variant="secondary" size={FONT_SIZES.xs}>
                    {[formatDate(r.date), r.hospital, r.doctor, TYPE_LABELS[r.type]].filter(Boolean).join(' › ')}
                  </AppText>
                </View>
              </View>
              {!!reply?.replyText && (
                <View style={styles.inline}>
                  <Volume2 size={14} color={COLORS.text.secondary} />
                  <AppText variant="secondary" size={FONT_SIZES.xs} style={styles.flex}>
                    Reading aloud: “{reply.replyText}”
                  </AppText>
                </View>
              )}
              <View style={styles.row}>
                <AppButton
                  label="Open"
                  variant="outline"
                  size="sm"
                  style={styles.flex}
                  onPress={() => navigation.navigate('Record', { recordId: r.id })}
                />
                <AppButton
                  label="Share with doctor"
                  size="sm"
                  style={styles.flex}
                  onPress={() => navigation.navigate('Main', { screen: 'Family' })}
                />
              </View>
            </View>
          ))}
        </View>
      )}

      {!!notice && (
        <View style={styles.notice}>
          <AppText size={FONT_SIZES.sm}>{notice}</AppText>
        </View>
      )}
      {clip && !recording && (
        <TouchableOpacity
          style={styles.clip}
          onPress={() => Sound.startPlayer(clip.path).catch(() => {})}
          accessibilityRole="button"
          accessibilityLabel="Play your recording"
        >
          <Play size={16} color={COLORS.text.primary} />
          <AppText size={FONT_SIZES.sm}>
            {ta ? 'உங்கள் பதிவு' : 'Your recording'} · {Sound.mmss(Math.round(clip.secs))}
          </AppText>
        </TouchableOpacity>
      )}

      <View style={styles.flex} />
      <TextInput
        ref={input}
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder={ta ? 'அல்லது இங்கே தட்டச்சு செய்யவும்' : 'Or type it here'}
        placeholderTextColor={COLORS.placeholder}
        returnKeyType="search"
        onSubmitEditing={submitTyped}
      />
      <Pressable
        style={[styles.mic, recording && styles.micOn]}
        onPressIn={startRecording}
        onPressOut={stopRecording}
        disabled={sending}
        accessibilityRole="button"
        accessibilityLabel="Hold to speak"
      >
        {sending ? <ActivityIndicator color={COLORS.white} /> : <Mic size={28} color={COLORS.white} />}
      </Pressable>
      <AppText variant="secondary" size={FONT_SIZES.xs} style={styles.center}>
        {micLabel}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.white, paddingHorizontal: SPACING.lg, gap: SPACING.md },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 44, height: 44, justifyContent: 'center' },
  lang: { width: 200 },
  bubble: {
    alignSelf: 'flex-end',
    maxWidth: '80%',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  result: { borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: RADIUS.lg, padding: SPACING.md, gap: SPACING.sm },
  match: { gap: SPACING.sm },
  matchRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
  row: { flexDirection: 'row', gap: SPACING.sm },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
    color: COLORS.text.primary,
    fontSize: FONT_SIZES.base,
  },
  mic: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  micOn: { transform: [{ scale: 1.15 }], backgroundColor: COLORS.status.error },
  inline: { flexDirection: 'row', gap: SPACING.xs, alignItems: 'center' },
  notice: { backgroundColor: COLORS.background, borderRadius: RADIUS.md, padding: SPACING.md },
  clip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
  },
});

export default VoiceScreen;
