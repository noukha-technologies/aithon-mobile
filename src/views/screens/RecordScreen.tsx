import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ImageURISource, Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';
import { FileText, Sparkles } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { Card, Chip, DocThumb, Empty, Note, Screen } from '@components/CareUI';
import careService from '@api/care/care.service';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { RootStackParamList } from '@navigation/types';
import { formatDate, isPdf, TYPE_LABELS } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { TYPO } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';
import { hs, ms } from '@config/measurements.config';

type Props = NativeStackScreenProps<RootStackParamList, 'Record'>;

// F1-4 / F2-4 Saved record: original pages, category, source and note. Nothing re-typed or interpreted.
// ponytail: pinch-to-zoom is iOS only (ScrollView zoom); Android needs a gesture-based zoom view.
const RecordScreen = ({ route, navigation }: Props) => {
  const { recordId, readOnly } = route.params;
  const { records, session } = useCare();
  const record = records.find((r) => r.id === recordId);
  const [page, setPage] = useState(0);
  const [src, setSrc] = useState<ImageURISource | null>(null);
  const [opening, setOpening] = useState(false);
  const file = record?.files[page];
  // Auto category: the AI is still reading the files and will fill the category (and doctor, if empty).
  const detecting = !!record?.files.some((f) => f.status === 'processing') && (record.category === 'Detecting…' || !record.doctor);

  useEffect(() => {
    setSrc(null);
    if (file && !isPdf(file)) careService.fileSource(file.id).then(setSrc);
  }, [file]);

  if (!record || !file) {
    return (
      <Screen onBack={navigation.goBack} title="Record">
        <Empty text="This record is no longer available." />
      </Screen>
    );
  }

  // PDFs open in the phone's browser through a short-lived share link (the file needs no app login there).
  // ponytail: each open creates a 1-hour link; add an in-app PDF viewer if that gets noisy.
  const openPdf = async () => {
    if (!session) return;
    setOpening(true);
    try {
      const link = await careService.createShare(session.id, 1);
      await Linking.openURL(`${Config.API_URL}/share/${link.token}/documents/${file.id}/file`);
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Could not open the PDF') });
    } finally {
      setOpening(false);
    }
  };

  return (
    <Screen
      onBack={navigation.goBack}
      title={`${TYPE_LABELS[record.type]} · ${page + 1} of ${record.files.length}`}
      footer={
        !readOnly && (
          <View style={styles.row}>
            <AppButton
              label="Open folder"
              variant="outline"
              style={styles.flex}
              onPress={() => navigation.navigate('Folder', { hospital: record.hospital, doctor: record.doctor ?? undefined })}
            />
            <AppButton label="Share" style={styles.flex} onPress={() => navigation.navigate('Main', { screen: 'Family' })} />
          </View>
        )
      }
    >
      {isPdf(file) ? (
        <TouchableOpacity style={[styles.preview, styles.center]} onPress={openPdf} accessibilityRole="button">
          <FileText size={ms(40)} color={COLORS.text.muted} />
          <AppText style={styles.fileName}>
            {file.file.name}
          </AppText>
          <AppButton label="Open PDF" size="sm" variant="outline" loading={opening} onPress={openPdf} />
        </TouchableOpacity>
      ) : (
        <ScrollView
          style={styles.preview}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          {src && <Image source={src} style={styles.image} resizeMode="contain" accessibilityLabel="Original page" />}
        </ScrollView>
      )}

      {record.files.length > 1 && (
        <View style={styles.thumbs}>
          {record.files.map((f, i) => (
            <TouchableOpacity
              key={f.id}
              onPress={() => setPage(i)}
              accessibilityRole="button"
              accessibilityLabel={`Page ${i + 1}`}
              accessibilityState={{ selected: i === page }}
            >
              <DocThumb doc={f} size={ms(60)} height={ms(52)} style={i === page && styles.thumbActive} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {detecting && (
        <Note>
          <View style={styles.aiRow}>
            <Sparkles size={18} color={COLORS.text.primary} />
            <AppText style={[styles.source, styles.flex]}>
              AI is reading this record
            </AppText>
            <ActivityIndicator size="small" color={COLORS.text.primary} />
          </View>
          <AppText style={styles.meta}>
            {record.category === 'Detecting…'
              ? `It will file it under the right body area${record.doctor ? '' : ' and add the doctor'}.`
              : 'It will add the doctor from the document.'}{' '}
            Usually under a minute. You can leave this screen.
          </AppText>
        </Note>
      )}
      <Card style={styles.details}>
        <View style={styles.chips}>
          <Chip label={record.category} tone="dark" />
          <Chip label={TYPE_LABELS[record.type]} tone="outline" />
        </View>
        <View>
          <AppText style={styles.source}>{[record.hospital, record.doctor].filter(Boolean).join(' › ')}</AppText>
          <AppText style={styles.meta}>
            {formatDate(record.date)}
            {record.addedBy ? ` · added by ${record.addedBy}` : ''}
          </AppText>
        </View>
        {!!record.note && (
          <Note>
            <AppText style={styles.noteLabel}>Note</AppText>
            <AppText style={styles.noteText}>{record.note}</AppText>
          </Note>
        )}
      </Card>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: SPACING.sm },
  center: { alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  preview: {
    height: hs(360),
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  image: { width: '100%', height: hs(358) },
  fileName: { ...TYPO.body, color: COLORS.text.secondary },
  thumbs: { flexDirection: 'row', gap: SPACING.sm, flexWrap: 'wrap' },
  thumbActive: { borderColor: COLORS.primary, borderWidth: 2 },
  details: { gap: SPACING.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  source: { ...TYPO.cardTitle, color: COLORS.text.primary },
  meta: { ...TYPO.caption, color: COLORS.text.secondary, marginTop: hs(2) },
  noteLabel: { ...TYPO.chip, color: COLORS.text.secondary },
  noteText: { ...TYPO.body, color: COLORS.text.primary },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
});

export default RecordScreen;
