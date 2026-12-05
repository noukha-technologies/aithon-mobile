import React, { useRef, useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mic, X } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { DocThumb, Segmented } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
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

// F4-2 Voice agent: Tamil / English; matches hospital, doctor, category, date.
// ponytail: speech comes from the keyboard's mic (Gboard voice typing handles Tamil); in-app speech-to-text
// and read-aloud need @react-native-voice/voice + a TTS module.
const VoiceScreen = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const { records } = useCare();
  const [lang, setLang] = useState<Lang>('en');
  const [text, setText] = useState('');
  const [asked, setAsked] = useState('');
  const input = useRef<React.ElementRef<typeof TextInput>>(null);
  const results = asked ? findRecords(records, asked) : [];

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
        {lang === 'ta' ? 'பதிவைக் கேளுங்கள்' : 'Ask for a record'}
      </AppText>
      <AppText variant="secondary" size={FONT_SIZES.sm}>
        {lang === 'ta'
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
            {results.length ? `Found ${results.length} record${results.length > 1 ? 's' : ''}` : 'No matching record. Try the hospital, doctor or type.'}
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

      <View style={styles.flex} />
      <TextInput
        ref={input}
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder={lang === 'ta' ? 'பேச கீபோர்டு மைக்கை அழுத்தவும்' : 'Tap the mic on your keyboard and speak'}
        placeholderTextColor={COLORS.placeholder}
        returnKeyType="search"
        onSubmitEditing={() => {
          setAsked(text.trim());
          setText('');
        }}
      />
      <TouchableOpacity
        style={styles.mic}
        onPress={() => input.current?.focus()}
        accessibilityRole="button"
        accessibilityLabel="Speak"
      >
        <Mic size={28} color={COLORS.white} />
      </TouchableOpacity>
      <AppText variant="secondary" size={FONT_SIZES.xs} style={styles.center}>
        {lang === 'ta' ? 'பேச அழுத்தவும்' : 'Tap to speak'}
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
});

export default VoiceScreen;
