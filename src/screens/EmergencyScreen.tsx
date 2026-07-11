import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as SMS from 'expo-sms';
import { useKeepAwake } from 'expo-keep-awake';
import { audioOut } from '../live/audioOut';
import { environment } from '../sensors/environment';
import { appStore, useAppState } from '../state/appStore';
import { Badge, Body, Button, Card, Divider, Label, Title } from '../components/ui';
import { theme } from '../theme';

export function EmergencyScreen() {
  const app = useAppState();
  const [strobeOn, setStrobeOn] = useState(false);
  useKeepAwake();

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
      `EMERGENCY - I need help.${position}`
    );
  };

  if (app.sosActive) {
    return (
      <View style={[styles.strobe, { backgroundColor: strobeOn ? '#ffffff' : theme.colors.red }]}>
        <Text style={[styles.strobeText, { color: strobeOn ? theme.colors.red : theme.colors.bgAlt }]}>
          SOS
        </Text>
        <Button title="STOP SOS" kind="danger" onPress={() => appStore.setSos(false)} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.inner}>
      <Card style={styles.hero}>
        <Label style={{ color: theme.colors.red }}>Emergency Response</Label>
        <Title style={styles.heroTitle}>High-visibility rescue tools</Title>
        <Body style={styles.heroCopy}>
          Keep emergency actions obvious, fast, and human-controlled. WildPal can draft, but you decide.
        </Body>
        <View style={styles.heroBadges}>
          <Badge text="SIREN READY" color={theme.colors.red} />
          <Badge text="HUMAN APPROVAL" color={theme.colors.amber} />
        </View>
      </Card>

      <Card style={{ borderColor: `${theme.colors.red}55` }}>
        <Label style={{ color: theme.colors.red }}>SOS Beacon</Label>
        <Title style={styles.sectionTitle}>Screen strobe plus siren</Title>
        <Body>
          Uses a full-screen flash pattern and synthesized siren so the signal works without extra assets.
        </Body>
        <View style={styles.actionRow}>
          <Button title="ACTIVATE SOS" kind="danger" onPress={() => appStore.setSos(true)} style={styles.flex1} />
        </View>
      </Card>

      <Card>
        <Label>Emergency SMS</Label>
        <Title style={styles.sectionTitle}>Draft and open the composer</Title>
        <Body>
          Opens the native SMS composer with your current coordinates prefilled for every saved contact.
        </Body>
        <View style={styles.actionRow}>
          <Button title="COMPOSE MESSAGE" onPress={() => void composeSms()} style={styles.flex1} />
        </View>
      </Card>

      <Card>
        <Label>Contacts</Label>
        <Title style={styles.sectionTitle}>Reach-out targets</Title>
        <Divider />
        {app.contacts.map((contact, i) => (
          <View key={i} style={styles.contactRow}>
            <View style={styles.contactDot} />
            <View style={styles.flex1}>
              <Text style={styles.contactName}>{contact.name}</Text>
              <Text style={styles.contactPhone}>{contact.phone}</Text>
            </View>
          </View>
        ))}
        <Body style={styles.noteText}>Contact editing can be added next once the core flow is locked in.</Body>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { padding: theme.spacing(4), paddingBottom: theme.spacing(8) },
  hero: {
    backgroundColor: theme.colors.redDim,
    borderColor: `${theme.colors.red}55`,
  },
  heroTitle: {
    fontSize: theme.font.size.xl,
    color: '#fff4ef',
    marginBottom: theme.spacing(1.5),
  },
  heroCopy: {
    color: '#ffd2c8',
  },
  heroBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
  },
  sectionTitle: {
    fontSize: theme.font.size.lg,
    marginBottom: theme.spacing(1.5),
  },
  actionRow: {
    marginTop: theme.spacing(3),
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
    paddingVertical: theme.spacing(2),
  },
  contactDot: {
    width: 8,
    height: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.red,
  },
  contactName: {
    color: theme.colors.text,
    fontWeight: '800',
    fontSize: theme.font.size.sm,
  },
  contactPhone: {
    color: theme.colors.textDim,
    marginTop: 2,
  },
  noteText: {
    color: theme.colors.textMute,
    marginTop: theme.spacing(2),
  },
  flex1: { flex: 1 },
  strobe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  strobeText: {
    fontSize: 96,
    fontWeight: '900',
    letterSpacing: 2,
  },
});
