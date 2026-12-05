import React, { useState } from 'react';
import { Building2 } from 'lucide-react-native';
import AppInput from '@components/AppInput';
import AppText from '@components/AppText';
import { Chip, Chips, Empty, ListRow, Screen, SectionTitle } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { useAppNavigation } from '@navigation/types';
import { FACT_TYPE_LABELS, formatDate, KIND_LABELS, PROVIDER_TYPE_LABELS } from '@utils/care.format';
import { COLORS } from '@config/colors.config';
import { FONT_SIZES } from '@config/typography.config';

export const UNKNOWN_PROVIDER = 'Unknown provider';

const RecordsScreen = () => {
  const nav = useAppNavigation();
  const { history, loading, refresh } = useCare();
  const [tab, setTab] = useState<'folders' | 'timeline'>('folders');
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const hit = (...parts: (string | null | undefined)[]) =>
    !query || parts.some((p) => p?.toLowerCase().includes(query));

  const documents = history?.documents ?? [];
  // Folders are made automatically from the provider name on each record.
  const folders = new Map<string, typeof documents>();
  for (const d of documents) {
    const key = d.provider.name || UNKNOWN_PROVIDER;
    folders.set(key, [...(folders.get(key) ?? []), d]);
  }

  return (
    <Screen title="Records" refreshing={loading} onRefresh={refresh}>
      <Chips>
        <Chip label="Folders" selected={tab === 'folders'} onPress={() => setTab('folders')} />
        <Chip label="Timeline" selected={tab === 'timeline'} onPress={() => setTab('timeline')} />
      </Chips>
      <AppInput placeholder="Search e.g. aspirin, lipid, Hospital A" value={q} onChangeText={setQ} />

      {tab === 'folders' && (
        <>
          {[...folders.entries()]
            .filter(([name, docs]) => hit(name, ...docs.map((d) => KIND_LABELS[d.kind])))
            .map(([name, docs]) => (
              <ListRow
                key={name}
                left={<Building2 size={22} color={COLORS.text.secondary} />}
                title={name}
                subtitle={`${PROVIDER_TYPE_LABELS[docs[0].provider.type]} · ${docs.length} record(s)`}
                onPress={() => nav.navigate('Folder', { providerName: name })}
              />
            ))}
          {documents.length === 0 && <Empty text="No records yet. Tap Add to scan one." />}
          <AppText variant="secondary" size={FONT_SIZES.xs}>
            Folders are created automatically when a record names a new hospital, lab or clinic.
          </AppText>
        </>
      )}

      {tab === 'timeline' &&
        (history?.timeline ?? []).map((day) => {
          const events = day.events.filter((e) => hit(e.title, e.detail, e.provider));
          if (!events.length) return null;
          return (
            <React.Fragment key={day.date ?? 'undated'}>
              <SectionTitle>{formatDate(day.date)}</SectionTitle>
              {events.map((e) => (
                <ListRow
                  key={e.factId}
                  title={e.title}
                  subtitle={[FACT_TYPE_LABELS[e.type], e.detail, e.provider, e.verification === 'pending' && 'not checked yet']
                    .filter(Boolean)
                    .join(' · ')}
                  onPress={e.documentId ? () => nav.navigate('Document', { documentId: e.documentId! }) : undefined}
                />
              ))}
            </React.Fragment>
          );
        })}
      {tab === 'timeline' && !history?.timeline.length && <Empty text="Details appear here once records are read." />}
    </Screen>
  );
};

export default RecordsScreen;
