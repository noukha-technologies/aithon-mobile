import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, ImageURISource, StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import { FileText } from 'lucide-react-native';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { Card, Chip, Chips, Empty, Note, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { Fact, MedicalDocument, Verification } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { RootStackParamList } from '@navigation/types';
import { FACT_TYPE_LABELS, factTitle, formatDate, KIND_LABELS } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';
import { RADIUS, SPACING } from '@config/spacing.config';

type Props = NativeStackScreenProps<RootStackParamList, 'Document'>;

const VERIFY_LABEL: Record<Verification, string> = {
  pending: 'Not checked',
  confirmed: 'Checked',
  edited: 'Corrected',
  rejected: 'Removed',
};

// One record: the original photo, plus every detail read from it with the exact text it came from.
// The caregiver confirms or removes each detail; only checked details reach the doctor.
const DocumentScreen = ({ route, navigation }: Props) => {
  const { documentId, readOnly } = route.params;
  const { refresh: refreshCare } = useCare();
  const [doc, setDoc] = useState<MedicalDocument | null>(null);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [image, setImage] = useState<ImageURISource | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await careService.getDocument(documentId);
      setDoc(res.document);
      setFacts(res.facts);
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Could not open record') });
    }
  }, [documentId]);

  useEffect(() => {
    load();
    careService.fileSource(documentId).then(setImage);
  }, [load, documentId]);

  // Still being read: check again shortly.
  useEffect(() => {
    if (doc?.status !== 'processing' && doc?.status !== 'uploaded') return;
    const t = setTimeout(load, 2500);
    return () => clearTimeout(t);
  }, [doc, load]);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
      await load();
      refreshCare();
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Something went wrong') });
    } finally {
      setBusy(null);
    }
  };

  const remove = () =>
    Alert.alert('Delete this record?', 'The photo and its details will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          run('delete', async () => {
            await careService.deleteDocument(documentId);
            refreshCare();
            navigation.goBack();
          }),
      },
    ]);

  const pending = facts.filter((f) => f.verification === 'pending');
  const isPdf = doc?.file.mime === 'application/pdf';

  return (
    <Screen
      title={doc ? KIND_LABELS[doc.kind] : 'Record'}
      subtitle={doc ? `${doc.provider.name ?? 'Unknown provider'} · ${formatDate(doc.docDate)}` : undefined}
      onBack={navigation.goBack}
      footer={
        !readOnly && pending.length > 0 && (
          <AppButton
            label={`Confirm all ${pending.length} details`}
            loading={busy === 'all'}
            fullWidth
            onPress={() => run('all', () => Promise.all(pending.map((f) => careService.verifyFact(f.id, 'confirmed'))))}
          />
        )
      }
    >
      {isPdf ? (
        <View style={[styles.preview, styles.center]}>
          <FileText size={40} color={COLORS.text.secondary} />
          <AppText variant="secondary" size={FONT_SIZES.sm}>
            {doc?.file.name}
          </AppText>
        </View>
      ) : (
        image && <Image source={image} style={styles.preview} resizeMode="contain" accessibilityLabel="Original record" />
      )}

      {(doc?.status === 'processing' || doc?.status === 'uploaded') && (
        <Note tone="info">
          <AppText size={FONT_SIZES.sm}>Reading this record… details will appear here.</AppText>
        </Note>
      )}
      {doc?.status === 'failed' && (
        <Note>
          <AppText size={FONT_SIZES.sm}>Could not read this record. {doc.error}</AppText>
          {!readOnly && <AppButton
            label="Try again"
            size="sm"
            variant="outline"
            loading={busy === 'retry'}
            onPress={() => run('retry', () => careService.reextract(documentId))}
          />}
        </Note>
      )}

      <SectionTitle>Details found ({facts.length})</SectionTitle>
      {doc?.status === 'extracted' && facts.length === 0 && <Empty text="No details were found on this record." />}
      {facts.map((f) => (
        <Card key={f.id} style={f.verification === 'rejected' && styles.rejected}>
          <View style={styles.between}>
            <AppText variant="secondary" size={FONT_SIZES.xs}>
              {FACT_TYPE_LABELS[f.type]}
              {f.confidence != null && f.confidence < 0.7 ? ' · low confidence' : ''}
            </AppText>
            <Chip
              label={VERIFY_LABEL[f.verification]}
              tone={f.verification === 'pending' ? 'warning' : f.verification === 'rejected' ? 'neutral' : 'success'}
            />
          </View>
          <AppText bold size={FONT_SIZES.md}>
            {factTitle(f.data)}
            {f.data.flag && f.data.flag !== 'normal' ? ` (${f.data.flag})` : ''}
          </AppText>
          {!!f.source?.snippet && (
            <AppText variant="secondary" size={FONT_SIZES.sm}>
              From the record: “{f.source.snippet}”{f.source.page ? ` · page ${f.source.page}` : ''}
            </AppText>
          )}
          {!readOnly && (
          <Chips>
            {f.verification !== 'confirmed' && f.verification !== 'edited' && (
              <Chip label="✓ Correct" onPress={() => run(f.id, () => careService.verifyFact(f.id, 'confirmed'))} />
            )}
            {f.verification !== 'rejected' && (
              <Chip label="✕ Wrong, remove" onPress={() => run(f.id, () => careService.verifyFact(f.id, 'rejected'))} />
            )}
            {f.verification !== 'pending' && (
              <Chip label="Undo" onPress={() => run(f.id, () => careService.verifyFact(f.id, 'pending'))} />
            )}
          </Chips>
          )}
        </Card>
      ))}

      {!readOnly && <AppButton label="Delete record" variant="ghost" onPress={remove} loading={busy === 'delete'} />}
    </Screen>
  );
};

const styles = StyleSheet.create({
  preview: { width: '100%', height: 320, borderRadius: RADIUS.lg, backgroundColor: COLORS.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rejected: { opacity: 0.5 },
});

export default DocumentScreen;
