import React, { useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AppButton from '@components/AppButton';
import { Chip, Chips, Empty, ListRow, Screen } from '@components/CareUI';
import { useCare } from '@hooks/useCare';
import { RootStackParamList } from '@navigation/types';
import { DocumentKind } from '@api/care/care.types';
import { formatDate, KIND_LABELS, PROVIDER_TYPE_LABELS } from '@utils/care.format';
import { UNKNOWN_PROVIDER } from './RecordsScreen';

type Props = NativeStackScreenProps<RootStackParamList, 'Folder'>;

const FolderScreen = ({ route, navigation }: Props) => {
  const { providerName } = route.params;
  const { history, loading, refresh } = useCare();
  const [kind, setKind] = useState<DocumentKind | null>(null);

  const docs = (history?.documents ?? []).filter((d) => (d.provider.name || UNKNOWN_PROVIDER) === providerName);
  const kinds = [...new Set(docs.map((d) => d.kind))];
  const shown = docs.filter((d) => !kind || d.kind === kind);

  return (
    <Screen
      title={providerName}
      subtitle={docs[0] ? `${PROVIDER_TYPE_LABELS[docs[0].provider.type]} · ${docs.length} item(s)` : undefined}
      onBack={navigation.goBack}
      refreshing={loading}
      onRefresh={refresh}
      footer={
        <AppButton
          label="+ Add record to this folder"
          variant="outline"
          fullWidth
          onPress={() =>
            navigation.navigate('Main', {
              screen: 'Add',
              params: { providerName: providerName === UNKNOWN_PROVIDER ? undefined : providerName },
            })
          }
        />
      }
    >
      {kinds.length > 1 && (
        <Chips>
          <Chip label={`All ${docs.length}`} selected={!kind} onPress={() => setKind(null)} />
          {kinds.map((k) => (
            <Chip
              key={k}
              label={`${KIND_LABELS[k]} ${docs.filter((d) => d.kind === k).length}`}
              selected={kind === k}
              onPress={() => setKind(k)}
            />
          ))}
        </Chips>
      )}
      {shown.map((d) => (
        <ListRow
          key={d.id}
          title={KIND_LABELS[d.kind]}
          subtitle={[
            formatDate(d.docDate),
            d.file.mime === 'application/pdf' ? 'PDF' : 'Photo',
            d.status === 'extracted' ? `${d.factCount} details` : d.status,
          ].join(' · ')}
          onPress={() => navigation.navigate('Document', { documentId: d.id })}
        />
      ))}
      {shown.length === 0 && <Empty text="Nothing here yet." />}
    </Screen>
  );
};

export default FolderScreen;
