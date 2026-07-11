// Tactical mission log cards for the shared ledger.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LedgerEvent } from '../agent/types';
import { MarkdownText } from './Markdown';
import { theme } from '../theme';

function rowMeta(event: LedgerEvent): { tag: string; color: string; text: string; note?: string } {
  switch (event.type) {
    case 'mission':
      return { tag: 'MISSION', color: theme.colors.accent, text: event.text };
    case 'handoff':
      return { tag: 'HANDOFF', color: theme.colors.blue, text: event.summary };
    case 'env':
      return { tag: 'SENSE', color: theme.colors.textDim, text: event.text };
    case 'decide':
      return {
        tag: `ACT -> ${event.action.action}`,
        color: theme.colors.accentStrong,
        text: event.action.thought,
        note: event.tokensPerSecond > 0 ? `${event.tokensPerSecond.toFixed(1)} tok/s` : undefined,
      };
    case 'observation':
      return {
        tag: event.ok ? 'RESULT' : 'FAILED / REPLAN',
        color: event.ok ? theme.colors.textDim : theme.colors.amber,
        text: event.text,
      };
    case 'repair':
      return { tag: `REPAIR #${event.attempt}`, color: theme.colors.amber, text: event.error };
    case 'approval_request':
      return {
        tag: 'NEEDS APPROVAL',
        color: theme.colors.amber,
        text: `${event.tool}: ${event.reason}`,
      };
    case 'approval_result':
      return {
        tag: event.approved ? 'APPROVED' : 'DENIED',
        color: event.approved ? theme.colors.accentStrong : theme.colors.amber,
        text: event.tool,
      };
    case 'ask_user':
      return { tag: 'ASKS YOU', color: theme.colors.blue, text: event.question };
    case 'user_reply':
      return { tag: 'YOU', color: theme.colors.blue, text: event.text };
    case 'note':
      return {
        tag: event.severity === 'danger' ? 'RED FLAG' : 'NOTE',
        color: event.severity === 'danger' ? theme.colors.red : theme.colors.amber,
        text: event.text,
      };
    case 'finish':
      return { tag: 'DONE', color: theme.colors.accentStrong, text: event.summary };
  }
}

export function TimelineRow(props: { event: LedgerEvent }) {
  const meta = rowMeta(props.event);
  return (
    <View style={styles.outer}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <View style={[styles.row, { borderColor: `${meta.color}35` }]}>
        <View style={styles.tagRow}>
          <Text style={[styles.tag, { color: meta.color }]}>{meta.tag}</Text>
          {meta.note ? <Text style={styles.note}>{meta.note}</Text> : null}
        </View>
        <MarkdownText style={styles.text}>{meta.text}</MarkdownText>
      </View>
    </View>
  );
}

export function ThoughtRow(props: { text: string }) {
  if (!props.text) return null;
  return (
    <View style={styles.outer}>
      <View style={[styles.dot, { backgroundColor: theme.colors.accentStrong }]} />
      <View style={[styles.row, { borderColor: `${theme.colors.accentStrong}35` }]}>
        <Text style={[styles.tag, { color: theme.colors.accentStrong }]}>THINKING...</Text>
        <Text style={[styles.text, styles.thought]}>{props.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: theme.radius.pill,
    marginTop: 13,
  },
  row: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing(2),
    marginBottom: 4,
  },
  tag: {
    flex: 1,
    fontFamily: theme.font.mono,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  note: {
    fontFamily: theme.font.mono,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: theme.colors.accent,
  },
  text: {
    color: theme.colors.text,
    fontSize: theme.font.size.sm,
    lineHeight: 19,
  },
  thought: {
    color: theme.colors.textDim,
    fontStyle: 'italic',
  },
});
