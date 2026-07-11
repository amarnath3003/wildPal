// Emergency: SOS strobe + synthesized siren + contacts + SMS compose.
// The agent's activate_sos / draft_emergency_sms tools land here (behind the
// human approval gate). Strobe is screen-based — works on every device.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as SMS from 'expo-sms';
import { useKeepAwake } from 'expo-keep-awake';
import { appStore, useAppState } from '../state/appStore';
import { audioOut } from '../live/audioOut';
import { environment } from '../sensors/environment';
import { Body, Button, Card, Label } from '../components/ui';
import { theme } from '../theme';

export function EmergencyScreen() {
  const app = useAppState();
  const [strobeOn, setStrobeOn] = useState(false);
  useKeepAwake();

  // SOS pattern: flash the screen and run the siren while sosActive.
  useEffect(() => {
    if (!app.sosActive) {
      audioOut.stopSiren();
      setStrobeOn(false);
      return;
    }
    audioOut.startSiren();
    const timer = setInterval(() => setStrobeOn(prev => !prev), 350);
    return () => {
      clearInterval(timer);
      audioOut.stopSiren();
    };
  }, [app.sosActive]);

  const composeSms = async () => {
    const available = await SMS.isAvailableAsync();
    if (!available) return;
    const here = environment.lastPosition;
    const position = here ? ` My position: ${here.lat.toFixed(5)}, ${here.lon.toFixed(5)}` : '';
    await SMS.sendSMSAsync(
      app.contacts.map(c => c.phone),
      `EMERGENCY — I need help.${position}`
    );
  };

  if (app.sosActive) {
    return (
      <View style={[styles.strobe, { backgroundColor: strobeOn ? '#ffffff' : theme.colors.red }]}>
        <Text style={styles.strobeText}>SOS</Text>
        <Button title="STOP SOS" kind="danger" onPress={() => appStore.setSos(false)} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.inner}>
      <Card style={{ borderColor: theme.colors.red }}>
        <Label style={{ color: theme.colors.red }}>SOS beacon</Label>
        <Body>Full-screen strobe + siren. Maximize volume and brightness first.</Body>
        <View style={{ marginTop: theme.spacing(2) }}>
          <Button title="ACTIVATE SOS" kind="danger" onPress={() => appStore.setSos(true)} />
        </View>
      </Card>

      <Card>
        <Label>Emergency SMS</Label>
        <Body>Opens the SMS composer to all contacts with your GPS position prefilled.</Body>
        <View style={{ marginTop: theme.spacing(2) }}>
          <Button title="COMPOSE EMERGENCY SMS" onPress={() => void composeSms()} />
        </View>
      </Card>

      <Card>
        <Label>Contacts</Label>
        {app.contacts.map((contact, i) => (
          <Body key={i}>
            {contact.name} — {contact.phone}
          </Body>
        ))}
        <Body style={{ color: theme.colors.textDim, marginTop: theme.spacing(1) }}>
          (Contact editing UI: instructions.md Phase 3)
        </Body>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { padding: theme.spacing(3) },
  strobe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  strobeText: { fontSize: 96, fontWeight: '900', color: '#000' },
});
