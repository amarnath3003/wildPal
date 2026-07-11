// Offline survival library: first-aid search + checklists + journal.
// Functional-minimal — instructions.md Phase 2/3 expands data and polish.
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { searchFirstAid, FIRST_AID } from '../data/firstaid';
import { useAppState, appStore } from '../state/appStore';
import { Body, Card, Label } from '../components/ui';
import { theme } from '../theme';

export function LibraryScreen() {
  const [query, setQuery] = useState('');
  const app = useAppState();
  const hits = query.trim() ? searchFirstAid(query, 3) : FIRST_AID.slice(0, 3);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.inner}>
      <TextInput
        style={styles.input}
        value={query}
        onChangeText={setQuery}
        placeholder="Search first aid… e.g. burn, snake, bleeding"
        placeholderTextColor={theme.colors.textDim}
      />
      {hits.map(entry => (
        <Card key={entry.id}>
          <Label>{entry.title}</Label>
          {entry.steps.map((step, i) => (
            <Body key={i}>• {step}</Body>
          ))}
          <Body style={{ color: theme.colors.red, marginTop: theme.spacing(1) }}>
            ⚑ {entry.redFlags.join(' · ')}
          </Body>
        </Card>
      ))}

      {Object.entries(app.checklists).map(([name, items]) => (
        <Card key={name}>
          <Label>Checklist: {name}</Label>
          {items.map((item, i) => (
            <Body
              key={i}
              onPress={() => appStore.toggleChecklistItem(name, i)}
              style={item.done ? styles.done : undefined}
            >
              {item.done ? '☑' : '☐'} {item.text}
            </Body>
          ))}
        </Card>
      ))}

      {app.journal.length > 0 && (
        <Card>
          <Label>Trip journal</Label>
          {app.journal.map((entry, i) => (
            <Body key={i}>
              {new Date(entry.at).toLocaleTimeString()} — {entry.text}
            </Body>
          ))}
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { padding: theme.spacing(3) },
  input: {
    backgroundColor: theme.colors.surfaceAlt,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    marginBottom: theme.spacing(3),
    fontSize: theme.font.size.sm,
  },
  done: { color: theme.colors.textDim, textDecorationLine: 'line-through' },
});
