import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { Card, Chip, Chips, Empty, ListRow, Note, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { History } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { RootStackParamList } from '@navigation/types';
import { formatDate, formatDateTime, patientLine } from '@utils/care.format';
import { FONT_SIZES } from '@config/typography.config';
import { SPACING } from '@config/spacing.config';

type Props = NativeStackScreenProps<RootStackParamList, 'Summary'>;

const latestOf = (h: History, kind: string) => h.documents.find((d) => d.kind === kind && d.status === 'extracted');

// The history sections, shared by the caregiver summary and Doctor Mode.
export const HistorySections = ({ history, onOpenDocument }: { history: History; onOpenDocument: (id: string) => void }) => {
  const conditions = [
    ...new Set([...(history.patient?.knownConditions ?? []), ...history.diagnoses.map((d) => d.name)]),
  ];
  const prescription = latestOf(history, 'prescription');
  const discharge = latestOf(history, 'discharge_summary');

  return (
    <>
      <Chips>
        {history.allergies.map((a) => (
          <Chip key={a.name} label={`Allergy: ${a.name}`} tone="dark" />
        ))}
        {!history.allergies.length && history.patient?.noKnownAllergies && <Chip label="No known allergies" />}
        {conditions.map((c) => (
          <Chip key={c} label={c} />
        ))}
      </Chips>

      {history.summary?.text && (
        <Card>
          <AppText variant="secondary" size={FONT_SIZES.xs}>
            Summary · {formatDateTime(history.summary.generatedAt)}
          </AppText>
          <AppText size={FONT_SIZES.base}>{history.summary.text}</AppText>
        </Card>
      )}

      <SectionTitle>Current medicines</SectionTitle>
      {history.medicationConflicts.map((c) => (
        <Note key={c.name}>
          <AppText bold size={FONT_SIZES.sm}>
            Check with family: {c.name}
          </AppText>
          {c.variants.map((v, i) => (
            <AppText key={i} size={FONT_SIZES.sm}>
              • {[v.dose, v.frequency].filter(Boolean).join(' ')} — {v.provider ?? 'unknown'}, {formatDate(v.date)}
            </AppText>
          ))}
        </Note>
      ))}
      {history.medications.map((m) => (
        <ListRow
          key={m.name}
          title={[m.name, m.dose, m.frequency].filter(Boolean).join(' · ')}
          subtitle={`${m.provider ?? 'Unknown'} · last seen ${formatDate(m.lastSeen)}`}
        />
      ))}
      {!history.medications.length && <Empty text="No medicines recorded yet." />}

      <SectionTitle>Recent tests</SectionTitle>
      {history.labs.map((l) => (
        <ListRow
          key={l.name}
          title={`${l.name}: ${l.latest.value}${l.latest.unit ? ` ${l.latest.unit}` : ''}`}
          subtitle={[
            l.latest.flag && l.latest.flag !== 'normal' && l.latest.flag.toUpperCase(),
            l.latest.refRange && `ref ${l.latest.refRange}`,
            l.latest.provider,
            formatDate(l.latest.date),
          ]
            .filter(Boolean)
            .join(' · ')}
        />
      ))}
      {history.vitals.slice(0, 3).map((v, i) => (
        <ListRow key={`v${i}`} title={`${v.name}: ${v.value}${v.unit ? ` ${v.unit}` : ''}`} subtitle={`${v.provider ?? ''} · ${formatDate(v.date)}`} />
      ))}
      {!history.labs.length && !history.vitals.length && <Empty text="No test results yet." />}

      {[...history.admissions, ...history.procedures].length > 0 && <SectionTitle>Admissions and procedures</SectionTitle>}
      {[...history.admissions, ...history.procedures].map((a) => (
        <ListRow key={a.name} title={a.name} subtitle={`${a.provider ?? ''} · ${formatDate(a.date)}`} />
      ))}

      <SectionTitle>Quick open</SectionTitle>
      {prescription && (
        <ListRow
          title="Latest prescription"
          subtitle={`${prescription.provider.name ?? ''} · ${formatDate(prescription.docDate)}`}
          onPress={() => onOpenDocument(prescription.id)}
        />
      )}
      {discharge && (
        <ListRow
          title="Last discharge summary"
          subtitle={`${discharge.provider.name ?? ''} · ${formatDate(discharge.docDate)}`}
          onPress={() => onOpenDocument(discharge.id)}
        />
      )}
      {!prescription && !discharge && <Empty text="No prescription or discharge summary yet." />}
    </>
  );
};

const SummaryScreen = ({ navigation }: Props) => {
  const { session, history, loading, refresh } = useCare();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
      await refresh();
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Something went wrong') });
    } finally {
      setBusy(null);
    }
  };

  if (!history || !session) {
    return (
      <Screen title="Summary" onBack={navigation.goBack}>
        <Empty text="Loading…" />
      </Screen>
    );
  }

  const p = history.patient;
  const pending = history.counts.pendingVerification;

  return (
    <Screen
      title="Summary for the doctor"
      subtitle={[p?.name, p && patientLine(p), `made ${formatDateTime(new Date().toISOString())}`].filter(Boolean).join(' · ')}
      onBack={navigation.goBack}
      refreshing={loading}
      onRefresh={refresh}
      footer={
        <View style={styles.row}>
          <AppButton label="Doctor Mode" variant="secondary" style={styles.flex} onPress={() => navigation.navigate('DoctorMode')} />
          <AppButton
            label="Share"
            variant="outline"
            style={styles.flex}
            onPress={() => navigation.navigate('Main', { screen: 'Share' })}
          />
        </View>
      }
    >
      {pending > 0 && (
        <Note>
          <AppText size={FONT_SIZES.sm}>
            {pending} details are not checked yet. The doctor only sees checked details. Open a record to check them one
            by one, or confirm all.
          </AppText>
          <AppButton
            label={`Confirm all ${pending}`}
            size="sm"
            variant="outline"
            loading={busy === 'all'}
            onPress={() => run('all', () => careService.verifyAll(session.id))}
          />
        </Note>
      )}

      {history.gaps.map((g) => (
        <Note key={g.key}>
          <AppText bold size={FONT_SIZES.sm}>
            Missing: {g.label}
          </AppText>
          {!!(g.prompt || g.reason) && <AppText size={FONT_SIZES.sm}>{g.prompt || g.reason}</AppText>}
          <Chips>
            <Chip label="Add record" onPress={() => navigation.navigate('Main', { screen: 'Add' })} />
            <Chip
              label="Doesn't have one"
              onPress={() => run(g.key, () => careService.setChecklistItem(session.id, g.key, 'skipped', 'Caregiver says there is none'))}
            />
            <Chip label="Skip" onPress={() => run(g.key, () => careService.setChecklistItem(session.id, g.key, 'skipped'))} />
          </Chips>
        </Note>
      ))}

      <HistorySections history={history} onOpenDocument={(id) => navigation.navigate('Document', { documentId: id })} />

      <AppButton
        label={history.summary ? 'Refresh written summary' : 'Write a short summary'}
        variant="ghost"
        loading={busy === 'summary'}
        onPress={() => run('summary', () => careService.generateSummary(session.id))}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACING.sm },
  flex: { flex: 1 },
});

export default SummaryScreen;
