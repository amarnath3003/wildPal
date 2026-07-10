import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { FIRST_AID, searchFirstAid } from '../data/firstaid';
import { GUIDES, type Guide } from '../data/library';
import { appStore, useAppState } from '../state/appStore';
import { Body, Card, Divider, Label, Title } from '../components/ui';
import { theme } from '../theme';

const CATEGORIES = ['FIRST AID', 'FIRE', 'SHELTER', 'WATER', 'NAVIGATION', 'SIGNALING'];

export function LibraryScreen() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('FIRST AID');
  const [openGuide, setOpenGuide] = useState<string | null>('fire');
  const app = useAppState();

  const searching = query.trim().length > 0;
  const hits = useMemo(() => {
    if (searching) return searchFirstAid(query, 5);
    return FIRST_AID.slice(0, 4);
  }, [query, searching]);
  const guides = useMemo(() => GUIDES.filter(g => g.category === category), [category]);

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

      {searching || category === 'FIRST AID'
        ? hits.length > 0
          ? hits.map(entry => (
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
          : (
            <Card>
              <Label>No match</Label>
              <Body style={styles.placeholderCopy}>
                Nothing matched "{query.trim()}". Try plainer words like burn, snake, cold, or bleeding.
              </Body>
            </Card>
          )
        : guides.map(guide => (
            <GuideCard
              key={guide.id}
              guide={guide}
              open={openGuide === guide.id}
              onToggle={() => setOpenGuide(prev => (prev === guide.id ? null : guide.id))}
            />
          ))}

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

function GuideCard(props: { guide: Guide; open: boolean; onToggle: () => void }) {
  const { guide, open } = props;
  return (
    <Card>
      <Pressable onPress={props.onToggle} style={styles.guideHead}>
        <View style={styles.flex1}>
          <Label>Field guide</Label>
          <Title style={styles.sectionTitle}>{guide.title}</Title>
        </View>
        <Text style={styles.chevron}>{open ? '–' : '+'}</Text>
      </Pressable>
      {open ? (
        <>
          <Divider />
          {guide.sections.map((section, i) => (
            <View key={i} style={i > 0 ? styles.guideSection : undefined}>
              <Text style={styles.guideHeading}>{section.heading}</Text>
              <Body style={styles.guideText}>{section.text}</Body>
            </View>
          ))}
        </>
      ) : (
        <Body style={styles.guideSummary}>{guide.summary}</Body>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  flex1: { flex: 1 },
  guideHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
  },
  chevron: {
    color: theme.colors.accent,
    fontSize: 24,
    fontWeight: '900',
    width: 24,
    textAlign: 'center',
  },
  guideSummary: {
    color: theme.colors.textDim,
    marginTop: theme.spacing(2),
  },
  guideSection: {
    marginTop: theme.spacing(3),
  },
  guideHeading: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: theme.spacing(1.5),
  },
  guideText: {
    color: theme.colors.textDim,
    lineHeight: 21,
  },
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
