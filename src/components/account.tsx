import React, { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Share, Text, TextInput, View } from 'react-native';
import { PRIVACY_URL } from '../config';
import { inviteLink, useCloud } from '../cloud/cloud';
import { C, F } from '../theme/tokens';
import { Body, Btn, Label, Mono, Panel, Tape, success } from './ui';

/** Sekcja konta w profilu: logowanie Google, kod znajomego, lista znajomych. */
export function AccountSection() {
  const cloud = useCloud();
  const [code, setCode] = useState('');
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!cloud.configured)
    return (
      <Panel variant="raised" padding={14}>
        <Label style={{ marginBottom: 4 }}>Konto</Label>
        <Body style={{ color: C.textMuted }}>Brak klucza serwera w pliku .env, więc konta są wyłączone. Aplikacja działa lokalnie.</Body>
      </Panel>
    );

  if (!cloud.session)
    return (
      <Panel variant="raised" padding={14}>
        <Label style={{ marginBottom: 6 }}>Konto · ランキング</Label>
        <Body style={{ marginBottom: 12 }}>
          Zaloguj się, żeby rywalizować z prawdziwymi znajomymi. Twoje maksy zapiszą się na koncie i nie znikną przy zmianie telefonu.
        </Body>
        <Btn label={cloud.busy ? 'Logowanie…' : 'Zaloguj przez Google'} variant="secondary" disabled={cloud.busy} onPress={cloud.signInWithGoogle} />
        {cloud.error && <Body style={{ color: C.danger, marginTop: 8, fontSize: 13 }}>{cloud.error}</Body>}
        <Body style={{ color: C.textFaint, fontSize: 12, marginTop: 10 }}>
          Logując się, akceptujesz{' '}
          <Text accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)} style={{ color: C.cyan, textDecorationLine: 'underline' }}>politykę prywatności</Text>.
        </Body>
      </Panel>
    );

  const add = async () => {
    if (!code.trim()) return;
    setAdding(true);
    setMsg(null);
    try {
      const f = await cloud.addFriend(code);
      success();
      setMsg({ ok: true, text: `Dodano: ${f.name || f.friend_code}` });
      setCode('');
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setAdding(false);
    }
  };

  const myCode = cloud.me?.friend_code;

  return (
    <View style={{ gap: 12 }}>
      <Label>Konto</Label>

      {/* twój kod */}
      <Panel variant="magenta" dots padding={14}>
        <Label style={{ color: C.ink000 }}>Twój kod znajomego</Label>
        {myCode ? (
          <Text selectable style={{ fontFamily: F.monoBold, fontSize: 36, color: C.ink000, letterSpacing: 2, marginVertical: 4 }}>{myCode}</Text>
        ) : (
          <ActivityIndicator color={C.ink000} style={{ marginVertical: 12, alignSelf: 'flex-start' }} />
        )}
        <Label style={{ color: C.ink000 }}>{cloud.session.user.email}</Label>
      </Panel>
      {myCode && (
        <Btn
          label="Zaproś znajomego"
          variant="toxic"
          onPress={() =>
            Share.share({
              message: `Dołącz do mnie w OVERLOAD i porównajmy maksy. Mój kod: ${myCode}\n${inviteLink(myCode)}`,
            }).catch(() => {})
          }
        />
      )}

      {/* dodaj kod */}
      <Panel padding={14}>
        <Label style={{ marginBottom: 8 }}>Dodaj znajomego kodem</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            placeholder="OVL-XXXX"
            placeholderTextColor={C.textFaint}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={8}
            onSubmitEditing={add}
            style={{ flex: 1, height: 48, borderWidth: 2, borderColor: C.lineStrong, backgroundColor: C.ink000, color: C.text, fontFamily: F.monoBold, fontSize: 18, paddingHorizontal: 12, letterSpacing: 2 }}
          />
          <Btn label={adding ? '…' : 'Dodaj'} variant="secondary" small disabled={adding || code.trim().length < 8} onPress={add} style={{ minHeight: 48 }} />
        </View>
        {msg && <Body style={{ color: msg.ok ? C.toxic : C.danger, marginTop: 8, fontSize: 13 }}>{msg.text}</Body>}
      </Panel>

      {/* lista znajomych */}
      <View>
        <Label style={{ marginBottom: 4 }}>Znajomi ({cloud.friends.length})</Label>
        {cloud.friends.length === 0 && <Body style={{ color: C.textMuted }}>Jeszcze nikogo. Wyślij komuś swój kod.</Body>}
        {cloud.friends.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderColor: C.line }}>
            <View style={{ flex: 1 }}>
              <Body bold>{f.name || 'Bez imienia'}</Body>
              <Mono size={11} style={{ color: C.textMuted }}>{f.friend_code} · {Object.keys(f.maxes ?? {}).length} ćwiczeń</Mono>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Usuń ${f.name} ze znajomych`}
              onPress={() =>
                Alert.alert('Usunąć ze znajomych?', `${f.name || f.friend_code} zniknie z twojego rankingu, a ty z jego.`, [
                  { text: 'Anuluj', style: 'cancel' },
                  { text: 'Usuń', style: 'destructive', onPress: () => cloud.removeFriend(f.id).catch(() => {}) },
                ])
              }
              style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: pressed ? 1 : 0, borderColor: C.danger })}
            >
              <Text style={{ fontFamily: F.monoBold, color: C.textFaint, fontSize: 15 }}>✕</Text>
            </Pressable>
          </View>
        ))}
      </View>

      {cloud.error && <Body style={{ color: C.danger, fontSize: 13 }}>{cloud.error}</Body>}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Tape color={C.paper} rotate={1}>Synchronizacja włączona</Tape>
      </View>
      <Btn label="Wyloguj" variant="ghost" onPress={cloud.signOut} />
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          Alert.alert(
            'Usunąć konto?',
            'Z serwera znikną na zawsze: twój profil, maksy, kod znajomego i lista znajomych. Dane zapisane na tym telefonie zostaną. Tego nie da się cofnąć.',
            [
              { text: 'Anuluj', style: 'cancel' },
              {
                text: 'Usuń konto',
                style: 'destructive',
                onPress: () =>
                  cloud.deleteAccount().then(
                    () => Alert.alert('Konto usunięte', 'Twoje dane zostały usunięte z serwera.'),
                    (e) => Alert.alert('Nie udało się', e instanceof Error ? e.message : String(e)),
                  ),
              },
            ],
          )
        }
        style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ fontFamily: F.monoBold, color: C.danger, fontSize: 12, letterSpacing: 1.5 }}>USUŃ KONTO</Text>
      </Pressable>
    </View>
  );
}
