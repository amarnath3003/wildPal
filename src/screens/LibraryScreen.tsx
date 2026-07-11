import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FIRST_AID, searchFirstAid } from '../data/firstaid';
import { appStore, useAppState } from '../state/appStore';
import { Body, Card, Divider, Label, Title } from '../components/ui';
import { theme } from '../theme';

const CATEGORIES = ['FIRST AID', 'SHELTER', 'WATER', 'FIRE', 'NAVIGATION', 'ANIMALS'];

export function LibraryScreen() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('FIRST AID');
  const app = useAppState();

  const hits = useMemo(() => {
    if (query.trim()) return searchFirstAid(query, 5);
    return FIRST_AID.slice(0, 4);
  }, [query]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.inner}>
      <Card style={styles.hero}>
        <Label>Offline Library</Label>
        <Title style={styles.heroTitle}>Field guide and mission records</Title>
        <Body style={styles.heroCopy}>
          Search first aid, inspect mission checklists, and review the trip journal without signal.
        </Body>
      </Card>

      <TextInput
        style={styles.input}
        value={query}
        onChangeText={setQuery}
        placeholder="Search first aid, burns, bleeding, snake bite"
        placeholderTextColor={theme.colors.textMute}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
        {CATEGORIES.map(item => {
          const active = item === category;
          return (
            <Pressable
              key={item}
              onPress={() => setCategory(item)}
              style={[
                styles.categoryChip,
                active ? styles.categoryChipActive : null,
              ]}
            >
              <Text style={[styles.categoryText, active ? styles.categoryTextActive : null]}>{item}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {category === 'FIRST AID' ? (
        hits.map(entry => (
          <Card key={entry.id}>
            <Label>First aid card</Label>
            <Title style={styles.sectionTitle}>{entry.title}</Title>
            <Divider />
            {entry.steps.map((step, i) => (
              <Body key={i} style={styles.stepText}>
                {i + 1}. {step}
              </Body>
            ))}
            <Text style={styles.redFlagText}>Red flags: {entry.redFlags.join(' / ')}</Text>
          </Card>
        ))
      ) : (
        <Card>
          <Label>{category}</Label>
          <Body style={styles.placeholderCopy}>
            This category shell is in place. The current seeded offline data is first-aid focused, and the layout is ready for additional survival content.
          </Body>
        </Card>
      )}

      {Object.entries(app.checklists).map(([name, items]) => (
        <Card key={name}>
          <Label>Checklist</Label>
          <Title style={styles.sectionTitle}>{name}</Title>
          <Divider />
          {items.map((item, i) => (
            <Pressable key={i} onPress={() => appStore.toggleChecklistItem(name, i)} style={styles.checkRow}>
              <View style={[styles.checkDot, item.done ? styles.checkDotDone : null]} />
              <Text style={[styles.checkText, item.done ? styles.checkDone : null]}>{item.text}</Text>
            </Pressable>
          ))}
        </Card>
      ))}

      <Card>
        <Label>Trip Journal</Label>
        <Title style={styles.sectionTitle}>Recent notes</Title>
        <Divider />
        {app.journal.length > 0 ? (
          app.journal
            .slice()
            .reverse()
            .map((entry, i) => (
              <View key={i} style={styles.journalRow}>
                <Text style={styles.journalTime}>{new Date(entry.at).toLocaleTimeString()}</Text>
                <Text style={styles.journalText}>{entry.text}</Text>
              </View>
            ))
        ) : (
          <Body style={styles.placeholderCopy}>No journal entries yet.</Body>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { padding: theme.spacing(4), paddingBottom: theme.spacing(8) },
  hero: {
    backgroundColor: theme.colors.surface,
    borderColor: `${theme.colors.accent}25`,
  },
  heroTitle: {
    fontSize: theme.font.size.xl,
    marginBottom: theme.spacing(1.5),
  },
  heroCopy: {
    color: theme.colors.textDim,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderSoft,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    marginBottom: theme.spacing(3),
    fontSize: theme.font.size.sm,
  },
  categoryRow: {
    gap: theme.spacing(2),
    paddingBottom: theme.spacing(2),
  },
  categoryChip: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },
  categoryChipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: `${theme.colors.accent}55`,
  },
  categoryText: {
    color: theme.colors.textDim,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  categoryTextActive: {
    color: theme.colors.bgAlt,
  },
  sectionTitle: {
    fontSize: theme.font.size.lg,
  },
  stepText: {
    marginBottom: theme.spacing(1.5),
  },
  redFlagText: {
    color: theme.colors.red,
    fontSize: 12,
    fontWeight: '700',
    marginTop: theme.spacing(2),
  },
  placeholderCopy: {
    color: theme.colors.textDim,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
    paddingVertical: theme.spacing(1.5),
  },
  checkDot: {
    width: 10,
    height: 10,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.textMute,
  },
  checkDotDone: {
    backgroundColor: theme.colors.accentStrong,
    borderColor: theme.colors.accentStrong,
  },
  checkText: {
    flex: 1,
    color: theme.colors.text,
    lineHeight: 20,
  },
  checkDone: {
    color: theme.colors.textMute,
    textDecorationLine: 'line-through',
  },
  journalRow: {
    paddingVertical: theme.spacing(1.5),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSoft,
  },
  journalTime: {
    color: theme.colors.accent,
    fontFamily: theme.font.mono,
    fontSize: 11,
    marginBottom: 4,
  },
  journalText: {
    color: theme.colors.text,
    lineHeight: 20,
  },
});
