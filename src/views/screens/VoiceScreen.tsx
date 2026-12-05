import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mic, Volume2, X } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { DocThumb, Segmented } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { isVoiceServiceReady, LiveVoice, PendingAction, VoiceEvent } from '@api/voice/liveVoice';
import { RootStackParamList } from '@navigation/types';
import { buildRecords, CareRecord, CATEGORIES, formatDate, RecordType, TYPE_LABELS } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { ms, ws } from '@config/measurements.config';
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

type Msg = { role: 'user' | 'assistant'; text: string; done: boolean };

const MIC_SIZE = ms(88);
const HALO_SIZE = ms(120);
const RINGS = [0, 1, 2];

// Rings that ripple out from the mic while it records. Skipped when the phone asks for reduced motion.
const PulseRings = ({ active }: { active: boolean }) => {
  const values = useRef(RINGS.map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (!active) return;
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      loop = Animated.loop(
        Animated.stagger(
          400,
          values.map((v) =>
            Animated.timing(v, { toValue: 1, duration: 1200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          ),
        ),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
      values.forEach((v) => v.setValue(0));
    };
  }, [active, values]);

  if (!active) return null;
  return (
    <>
      {values.map((v, i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={[
            styles.ring,
            {
              opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
            },
          ]}
        />
      ))}
    </>
  );
};

// F4-2 Voice agent "Saathi" (aithon-agent-service, live speech-to-speech): Tamil / English; finds records by
// hospital, doctor, category, date and answers aloud. Records it finds show with Open / Share; actions that change
// data come back for Confirm / Cancel. Without VOICE_API_URL (or if the service is down) search runs on the phone.
const VoiceScreen = ({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const { records, session } = useCare();
  const [lang, setLang] = useState<Lang>('en');
  const [status, setStatus] = useState<'offline' | 'connecting' | 'live'>(isVoiceServiceReady ? 'connecting' : 'offline');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [found, setFound] = useState<CareRecord[] | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [talking, setTalking] = useState(false);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  // Between the question and the first word of the answer: show a loader, and log how long it took.
  const [thinking, setThinking] = useState<null | 'thinking' | 'looking'>(null);
  const askedAt = useRef(0);
  const voice = useRef<LiveVoice | null>(null);
  const recordsRef = useRef(records);
  recordsRef.current = records;
  const ta = lang === 'ta';

  // Agent results name documents; show the records (all pages) they belong to.
  const recordsForDocs = (docIds: string[]) =>
    recordsRef.current.filter((r) => r.files.some((f) => docIds.includes(f.id)));

  // One live session per screen visit and language; closed when the screen closes.
  useEffect(() => {
    if (!isVoiceServiceReady) return;
    // New language = fresh conversation: drop the old one's bubbles, cards and pending action.
    setStatus('connecting');
    setMsgs([]);
    setFound(null);
    setPending(null);
    setNotice(null);
    setTalking(false);
    setThinking(null);
    const live = new LiveVoice((e: VoiceEvent) => {
      switch (e.type) {
        case 'ready':
          setStatus('live');
          setNotice(null);
          break;
        case 'transcript':
          if (e.role === 'assistant') {
            setThinking((t) => {
              if (t && askedAt.current) console.log('[Voice] answer started after', Date.now() - askedAt.current, 'ms');
              return null;
            });
          }
          // Transcripts arrive in pieces; keep adding to the open bubble of the same speaker.
          setMsgs((m) => {
            const last = m[m.length - 1];
            if (last && last.role === e.role && !last.done) {
              return [...m.slice(0, -1), { ...last, text: `${last.text}${e.text}` }];
            }
            return [...m, { role: e.role, text: e.text, done: false }];
          });
          break;
        case 'tool_call':
          console.log('[Voice] tool', e.name, 'at', askedAt.current ? Date.now() - askedAt.current : '?', 'ms');
          setThinking('looking');
          break;
        case 'turn_complete':
          setThinking(null);
          setMsgs((m) => m.map((x) => ({ ...x, done: true })));
          break;
        case 'tool_result': {
          if (e.status === 'needs_confirmation' && e.action) {
            setPending(e.action);
            setThinking(null);
          }
          if (e.status === 'ok' && e.result) {
            const docs = e.result.matches ?? e.result.documents ?? (e.result.document ? [e.result.document] : null);
            if (Array.isArray(docs)) {
              const ids = docs.map((d: { id?: string }) => d.id).filter(Boolean) as string[];
              const matched = recordsForDocs(ids);
              setFound(matched.length ? matched : buildRecords(docs));
            }
          }
          break;
        }
        case 'error':
          setThinking(null);
          setNotice(e.message);
          break;
        case 'closed':
          setThinking(null);
          setStatus('offline');
          break;
      }
    });
    voice.current = live;
    live.connect(lang, session?.id);
    return () => {
      live.close();
      voice.current = null;
    };
  }, [lang, session?.id]);

  const startTalking = async () => {
    if (!voice.current || status !== 'live') return;
    setFound(null);
    if (await voice.current.startMic()) setTalking(true);
  };

  const startThinking = () => {
    askedAt.current = Date.now();
    setThinking('thinking');
  };

  const stopTalking = () => {
    if (talking) startThinking(); // released after speaking: the answer is on its way
    setTalking(false);
    voice.current?.stopMic();
  };

  // Never leave the loader up if no answer comes (e.g. nothing was heard).
  useEffect(() => {
    if (!thinking) return;
    const t = setTimeout(() => setThinking(null), 30000);
    return () => clearTimeout(t);
  }, [thinking]);

  const submitTyped = () => {
    const q = text.trim();
    if (!q) return;
    setText('');
    if (status === 'live' && voice.current) {
      setFound(null);
      setMsgs((m) => [...m, { role: 'user', text: q, done: true }]);
      startThinking();
      voice.current.sendText(q);
    } else {
      setMsgs([{ role: 'user', text: q, done: true }]);
      setFound(findRecords(records, q));
    }
  };

  const answer = (ok: boolean) => {
    if (!pending) return;
    if (ok) voice.current?.confirm(pending.action_id);
    else voice.current?.cancel(pending.action_id);
    setPending(null);
  };

  const micLabel = talking
    ? ta
      ? 'கேட்கிறது… விட்டால் அனுப்பும்'
      : 'Listening… release to send'
    : status === 'connecting'
    ? ta
      ? 'இணைக்கிறது…'
      : 'Connecting…'
    : status === 'live'
    ? ta
      ? 'பேச அழுத்திப் பிடிக்கவும்'
      : 'Hold to speak'
    : ta
    ? 'குரல் சேவை இல்லை · தட்டச்சு செய்யவும்'
    : 'Voice offline · type instead';

  return (
    <View style={[styles.screen, { paddingTop: insets.top + SPACING.md, paddingBottom: insets.bottom + SPACING.lg }]}>
      <View style={styles.top}>
        <TouchableOpacity onPress={navigation.goBack} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
          <X size={ms(18)} color={COLORS.text.primary} />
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

      <View style={styles.heading}>
      <AppText style={styles.title}>
        {ta ? 'பதிவைக் கேளுங்கள்' : 'Ask for a record'}
      </AppText>
      <AppText style={styles.hint}>
        {ta
          ? 'உதாரணம்: “கடைசி டிஸ்சார்ஜ்” · “புதிய மருந்து சீட்டு” · “Hospital B பில்”'
          : 'Try: “Last discharge summary” · “Latest prescription” · “Hospital B bills”'}
      </AppText>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.chat}>
        {msgs.map((m, i) => (
          <View key={i} style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.botBubble]}>
            {m.role === 'assistant' && <Volume2 size={ms(16)} color={COLORS.primary} />}
            <AppText style={[styles.bubbleText, m.role === 'user' && styles.userText]}>
              {m.text}
            </AppText>
          </View>
        ))}

        {thinking && (
          <View style={[styles.bubble, styles.botBubble]} accessibilityLiveRegion="polite">
            <ActivityIndicator size="small" color={COLORS.primary} />
            <AppText style={[styles.bubbleText, styles.thinkingText]}>
              {thinking === 'looking'
                ? lang === 'ta'
                  ? 'பதிவுகளைத் தேடுகிறது…'
                  : 'Looking up records…'
                : lang === 'ta'
                ? 'யோசிக்கிறது…'
                : 'Thinking…'}
            </AppText>
          </View>
        )}

        {found && (
          <View style={styles.result}>
            <AppText style={styles.caption}>
              {found.length
                ? `Found ${found.length} record${found.length > 1 ? 's' : ''}`
                : 'No matching record. Try the hospital, doctor or type.'}
            </AppText>
            {found.map((r) => (
              <View key={r.id} style={styles.match}>
                <View style={styles.matchRow}>
                  <DocThumb doc={r.files[0]} size={ws(52)} height={ws(64)} />
                  <View style={styles.flex}>
                    <AppText style={styles.matchTitle}>
                      {r.category} · {TYPE_LABELS[r.type]}
                    </AppText>
                    <AppText style={styles.caption}>
                      {[formatDate(r.date), r.hospital, r.doctor, TYPE_LABELS[r.type]].filter(Boolean).join(' › ')}
                    </AppText>
                  </View>
                </View>
                <View style={styles.row}>
                  <AppButton
                    label="Open"
                    variant="outline"
                    style={styles.flex}
                    onPress={() => navigation.navigate('Record', { recordId: r.id })}
                  />
                  <AppButton
                    label="Share with doctor"
                    style={styles.flex}
                    onPress={() => navigation.navigate('Main', { screen: 'Family' })}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {pending && (
          <View style={styles.result}>
            <AppText style={styles.body}>{pending.prompt}</AppText>
            <View style={styles.row}>
              <AppButton label="Cancel" variant="outline" style={styles.flex} onPress={() => answer(false)} />
              <AppButton label="Confirm" style={styles.flex} onPress={() => answer(true)} />
            </View>
          </View>
        )}

        {!!notice && (
          <View style={styles.notice}>
            <AppText style={styles.body}>{notice}</AppText>
          </View>
        )}
      </ScrollView>

      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder={ta ? 'அல்லது இங்கே தட்டச்சு செய்யவும்' : 'Or type it here'}
        placeholderTextColor={COLORS.placeholder}
        returnKeyType="search"
        onSubmitEditing={submitTyped}
      />
      <View style={styles.micWrap}>
        {!talking && <View style={styles.halo} />}
        <PulseRings active={talking} />
        <Pressable
          style={[styles.mic, talking && styles.micOn, status !== 'live' && styles.micOff]}
          onPressIn={startTalking}
          onPressOut={stopTalking}
          disabled={status !== 'live'}
          accessibilityRole="button"
          accessibilityLabel="Hold to speak"
          accessibilityState={{ disabled: status !== 'live' }}
        >
          {status === 'connecting' ? <ActivityIndicator color={COLORS.white} /> : <Mic size={ms(36)} color={COLORS.white} />}
        </Pressable>
      </View>
      <AppText style={styles.micLabel}>
        {micLabel}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: SPACING.lg, gap: ws(14) },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: {
    width: ms(40),
    height: ms(40),
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lang: { width: ws(190) },
  heading: { gap: SPACING.xs },
  title: { ...TYPO.screenTitle, color: COLORS.text.primary },
  hint: { ...TYPO.caption, color: COLORS.text.secondary },
  caption: { ...TYPO.caption, color: COLORS.text.secondary },
  body: { ...TYPO.body, color: COLORS.text.primary },
  chat: { gap: SPACING.md, paddingVertical: SPACING.sm },
  bubble: { maxWidth: '80%', paddingVertical: SPACING.md, paddingHorizontal: ws(14), flexDirection: 'row', gap: SPACING.sm },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    borderBottomRightRadius: ms(4),
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    borderBottomLeftRadius: ms(4),
  },
  bubbleText: { ...TYPO.body, color: COLORS.text.primary, flexShrink: 1 },
  thinkingText: { color: COLORS.text.secondary },
  userText: { color: COLORS.text.white },
  result: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: ws(14),
    gap: SPACING.md,
  },
  match: { gap: SPACING.md },
  matchRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
  matchTitle: { ...TYPO.cardTitle, color: COLORS.text.primary },
  row: { flexDirection: 'row', gap: SPACING.sm },
  notice: { backgroundColor: COLORS.surfaceMuted, borderRadius: RADIUS.lg, padding: SPACING.md },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: ms(48),
    color: COLORS.text.primary,
    ...TYPO.body,
  },
  // Room for the rings to grow (up to 2x the mic) without being clipped or pushing the layout.
  micWrap: { alignSelf: 'center', width: HALO_SIZE, height: HALO_SIZE, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  // Pale brand halo behind the idle mic.
  halo: {
    position: 'absolute',
    width: HALO_SIZE,
    height: HALO_SIZE,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primaryLight,
  },
  ring: {
    position: 'absolute',
    width: MIC_SIZE,
    height: MIC_SIZE,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  mic: {
    width: MIC_SIZE,
    height: MIC_SIZE,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Red is reserved for allergy / emergency, so recording uses the darker brand green.
  micOn: { transform: [{ scale: 1.1 }], backgroundColor: COLORS.primaryDark },
  micOff: { backgroundColor: COLORS.text.disabled },
  micLabel: { ...TYPO.label, color: COLORS.text.secondary, textAlign: 'center' },
});

export default VoiceScreen;
