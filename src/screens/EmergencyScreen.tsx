import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as SMS from 'expo-sms';
import { useKeepAwake } from 'expo-keep-awake';
import { audioOut } from '../live/audioOut';
import { environment } from '../sensors/environment';
import { appStore, useAppState, type Contact } from '../state/appStore';
import { Badge, Body, Button, Card, Divider, Label, Title } from '../components/ui';
import { theme } from '../theme';

const WHISTLE_CODES: Array<{ pattern: string; meaning: string }> = [
  { pattern: '1 blast', meaning: '“Where are you?” / acknowledge — searchers reply with one back' },
  { pattern: '2 blasts', meaning: '“Come to me” — call a group member in' },
  { pattern: '3 blasts', meaning: 'DISTRESS — I need help. Pause, then repeat every minute' },
  { pattern: 'SOS · · · — — — · · ·', meaning: 'Universal distress by whistle, light, or flash' },
];

export function EmergencyScreen() {
  const app = useAppState();
  const [strobeOn, setStrobeOn] = useState(false);
  const [mirrorOn, setMirrorOn] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftPhone, setDraftPhone] = useState('');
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

  const addContact = () => {
    const name = newName.trim();
    const phone = newPhone.trim();
    if (!name || !phone) return;
    appStore.setContacts([...app.contacts, { name, phone }]);
    setNewName('');
    setNewPhone('');
  };

  const startEdit = (index: number, contact: Contact) => {
    setEditIndex(index);
    setDraftName(contact.name);
    setDraftPhone(contact.phone);
  };

  const saveEdit = () => {
    if (editIndex == null) return;
    const name = draftName.trim();
    const phone = draftPhone.trim();
    if (!name || !phone) return;
    appStore.setContacts(app.contacts.map((c, i) => (i === editIndex ? { name, phone } : c)));
    setEditIndex(null);
  };

  const deleteContact = (index: number) => {
    appStore.setContacts(app.contacts.filter((_, i) => i !== index));
    if (editIndex === index) setEditIndex(null);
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

  if (mirrorOn) {
    return (
      <Pressable style={styles.mirror} onPress={() => setMirrorOn(false)}>
        <Text style={styles.mirrorHint}>
          Angle the bright screen toward aircraft, vehicles, or distant searchers.{'\n'}
          Flash it toward any sound or movement. Tap anywhere to exit.
        </Text>
      </Pressable>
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
        <Label>Signal Mirror</Label>
        <Title style={styles.sectionTitle}>Full-brightness flash screen</Title>
        <Body>
          Turns the whole screen white to reflect and flash at rescuers — visible for miles in sunlight.
        </Body>
        <View style={styles.actionRow}>
          <Button title="OPEN SIGNAL MIRROR" kind="ghost" onPress={() => setMirrorOn(true)} style={styles.flex1} />
        </View>
      </Card>

      <Card>
        <Label>Whistle Codes</Label>
        <Title style={styles.sectionTitle}>Sound signals carry farthest</Title>
        <Divider />
        {WHISTLE_CODES.map((code, i) => (
          <View key={i} style={styles.whistleRow}>
            <View style={styles.whistlePattern}>
              <Text style={styles.whistlePatternText}>{code.pattern}</Text>
            </View>
            <Text style={styles.whistleMeaning}>{code.meaning}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <Label>Contacts</Label>
        <Title style={styles.sectionTitle}>Reach-out targets</Title>
        <Divider />
        {app.contacts.length === 0 ? (
          <Body style={styles.noteText}>No contacts yet — add at least one below.</Body>
        ) : (
          app.contacts.map((contact, i) =>
            editIndex === i ? (
              <View key={i} style={styles.editRow}>
                <TextInput
                  style={styles.input}
                  value={draftName}
                  onChangeText={setDraftName}
                  placeholder="Name"
                  placeholderTextColor={theme.colors.textMute}
                />
                <TextInput
                  style={styles.input}
                  value={draftPhone}
                  onChangeText={setDraftPhone}
                  placeholder="Phone"
                  placeholderTextColor={theme.colors.textMute}
                  keyboardType="phone-pad"
                />
                <View style={styles.inlineActions}>
                  <Button title="SAVE" onPress={saveEdit} style={styles.flex1} />
                  <Button title="CANCEL" kind="ghost" onPress={() => setEditIndex(null)} style={styles.flex1} />
                </View>
              </View>
            ) : (
              <View key={i} style={styles.contactRow}>
                <View style={styles.contactDot} />
                <View style={styles.flex1}>
                  <Text style={styles.contactName}>{contact.name}</Text>
                  <Text style={styles.contactPhone}>{contact.phone}</Text>
                </View>
                <Pressable onPress={() => startEdit(i, contact)} hitSlop={8}>
                  <Text style={styles.contactAction}>EDIT</Text>
                </Pressable>
                <Pressable onPress={() => deleteContact(i)} hitSlop={8}>
                  <Text style={[styles.contactAction, { color: theme.colors.red }]}>DELETE</Text>
                </Pressable>
              </View>
            )
          )
        )}

        <View style={styles.addBox}>
          <Text style={styles.addLabel}>Add contact</Text>
          <TextInput
            style={styles.input}
            value={newName}
            onChangeText={setNewName}
            placeholder="Name (e.g. Ranger station)"
            placeholderTextColor={theme.colors.textMute}
          />
          <TextInput
            style={styles.input}
            value={newPhone}
            onChangeText={setNewPhone}
            placeholder="Phone (e.g. 112)"
            placeholderTextColor={theme.colors.textMute}
            keyboardType="phone-pad"
          />
          <Button title="ADD CONTACT" onPress={addContact} disabled={!newName.trim() || !newPhone.trim()} />
        </View>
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
  whistleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSoft,
  },
  whistlePattern: {
    minWidth: 96,
  },
  whistlePatternText: {
    color: theme.colors.accent,
    fontFamily: theme.font.mono,
    fontSize: 12,
    fontWeight: '800',
  },
  whistleMeaning: {
    flex: 1,
    color: theme.colors.textDim,
    fontSize: 13,
    lineHeight: 18,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSoft,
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
  contactAction: {
    color: theme.colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  editRow: {
    paddingVertical: theme.spacing(2),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSoft,
  },
  addBox: {
    marginTop: theme.spacing(3),
  },
  addLabel: {
    color: theme.colors.textMute,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: theme.spacing(2),
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderSoft,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    marginBottom: theme.spacing(2),
    fontSize: theme.font.size.sm,
  },
  inlineActions: {
    flexDirection: 'row',
    gap: theme.spacing(2),
    marginTop: theme.spacing(1),
  },
  noteText: {
    color: theme.colors.textMute,
    marginBottom: theme.spacing(2),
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
  mirror: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing(6),
  },
  mirrorHint: {
    color: '#111111',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 24,
  },
});
