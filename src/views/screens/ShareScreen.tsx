import React, { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import QRCode from 'react-native-qrcode-svg';
import Toast from 'react-native-toast-message';
import AppButton from '@components/AppButton';
import AppText from '@components/AppText';
import { Card, Chip, Chips, Empty, ListRow, Note, Screen, SectionTitle } from '@components/CareUI';
import careService from '@api/care/care.service';
import { ShareLink } from '@api/care/care.types';
import { getErrorMessage } from '@api/auth/auth.service';
import { useCare } from '@hooks/useCare';
import { formatDateTime } from '@utils/care.format';
import { FONT_SIZES } from '@config/typography.config';
import { SPACING } from '@config/spacing.config';

const TTL_OPTIONS = [
  { hours: 24, label: '24 hours' },
  { hours: 48, label: '2 days' },
  { hours: 168, label: '7 days' },
];

// Consent step: the caregiver chooses to share, for how long, and can revoke at any time.
// The doctor opens the link in a browser (no app, no login) and sees checked details only.
const ShareScreen = () => {
  const { session, history, refresh } = useCare();
  const [ttl, setTtl] = useState(48);
  const [link, setLink] = useState<ShareLink | null>(null);
  const [shares, setShares] = useState<ShareLink[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const loadShares = useCallback(async () => {
    if (!session) return;
    try {
      setShares(await careService.listShares(session.id));
    } catch {
      // list is informational; the create button still works
    }
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      loadShares();
    }, [loadShares]),
  );
  useEffect(() => {
    if (link && !shares.some((s) => s.token === link.token && s.active)) setLink(null);
  }, [shares, link]);

  const create = async () => {
    if (!session) return;
    setBusy('create');
    try {
      setLink(await careService.createShare(session.id, ttl));
      loadShares();
      refresh();
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Could not create link') });
    } finally {
      setBusy(null);
    }
  };

  const revoke = async (token: string) => {
    setBusy(token);
    try {
      await careService.revokeShare(token);
      await loadShares();
      Toast.show({ type: 'success', text1: 'Link turned off' });
    } catch (e) {
      Toast.show({ type: 'error', text1: getErrorMessage(e, 'Could not revoke') });
    } finally {
      setBusy(null);
    }
  };

  const pending = history?.counts.pendingVerification ?? 0;
  const name = history?.patient?.name ?? 'the patient';

  return (
    <Screen title="Share with doctor" subtitle="Time-limited link. Turn it off any time." onRefresh={loadShares}>
      {pending > 0 && (
        <Note>
          <AppText size={FONT_SIZES.sm}>
            {pending} details are not checked yet and will not be shown to the doctor. Check them in the summary first.
          </AppText>
        </Note>
      )}

      {link ? (
        <Card style={styles.center}>
          <AppText bold>Ask the doctor to scan this</AppText>
          <View style={styles.qr}>
            <QRCode value={link.url} size={200} />
          </View>
          <AppText variant="secondary" size={FONT_SIZES.sm}>
            Works until {formatDateTime(link.expiresAt)}
          </AppText>
          <AppButton
            label="Send link (WhatsApp, SMS…)"
            variant="outline"
            fullWidth
            onPress={() =>
              Share.share({
                message: `Medical history of ${name} (shared by family, expires ${formatDateTime(link.expiresAt)}): ${link.url}`,
              })
            }
          />
          <AppButton label="Done" variant="ghost" onPress={() => setLink(null)} />
        </Card>
      ) : (
        <Card>
          <AppText bold>How long can the doctor see it?</AppText>
          <Chips>
            {TTL_OPTIONS.map((o) => (
              <Chip key={o.hours} label={o.label} selected={ttl === o.hours} onPress={() => setTtl(o.hours)} />
            ))}
          </Chips>
          <AppButton label="Create link and QR" onPress={create} loading={busy === 'create'} disabled={!session} fullWidth />
        </Card>
      )}

      <SectionTitle>Sharing history</SectionTitle>
      {shares.length === 0 && <Empty text="Nothing shared yet." />}
      {shares.map((s) => (
        <View key={s.token} style={styles.shareRow}>
          <View style={styles.flex}>
            <ListRow
              title={s.active ? `Active · until ${formatDateTime(s.expiresAt)}` : s.revokedAt ? 'Turned off' : 'Expired'}
              subtitle={`Opened ${s.views ?? 0} time(s)${s.lastViewedAt ? ` · last ${formatDateTime(s.lastViewedAt)}` : ''}`}
            />
          </View>
          {s.active && (
            <AppButton label="Turn off" size="sm" variant="ghost" loading={busy === s.token} onPress={() => revoke(s.token)} />
          )}
        </View>
      ))}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  qr: { padding: SPACING.md },
  shareRow: { flexDirection: 'row', alignItems: 'center' },
});

export default ShareScreen;
