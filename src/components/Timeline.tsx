// The mission timeline — the "that's a loop, not an arrow" visual. Every
// ledger event renders as a typed row; recoveries (repair, failed tools) are
// amber, red flags red, cloud handoffs blue.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LedgerEvent } from '../agent/types';
import { theme } from '../theme';

function rowMeta(event: LedgerEvent): { tag: string; color: string; text: string } {
  switch (event.type) {
    case 'mission':
      return { tag: 'MISSION', color: theme.colors.accent, text: event.text };
    case 'handoff':
      return { tag: 'HANDOFF', color: theme.colors.blue, text: event.summary };
    case 'env':
      return { tag: 'SENSE', color: theme.colors.textDim, text: event.text };
    case 'decide':
      return {
        tag: `ACT → ${event.action.action}`,
        color: theme.colors.accent,
        text: event.action.thought,
      };
    case 'observation':
      return {
        tag: event.ok ? 'RESULT' : 'FAILED — REPLANNING',
        color: event.ok ? theme.colors.textDim : theme.colors.amber,
        text: event.text,
      };
    case 'repair':
      return {
        tag: `REPAIR #${event.attempt}`,
        color: theme.colors.amber,
        text: event.error,
      };
    case 'approval_request':
      return {
        tag: 'NEEDS APPROVAL',
        color: theme.colors.amber,
        text: `${event.tool}: ${event.reason}`,
      };
    case 'approval_result':
      return {
        tag: event.approved ? 'APPROVED' : 'DENIED',
        color: event.approved ? theme.colors.accent : theme.colors.amber,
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
      return { tag: 'DONE', color: theme.colors.accent, text: event.summary };
  }
}

export function TimelineRow(props: { event: LedgerEvent }) {
  const meta = rowMeta(props.event);
  return (
    <View style={[styles.row, { borderLeftColor: meta.color }]}>
      <Text style={[styles.tag, { color: meta.color }]}>{meta.tag}</Text>
      <Text style={styles.text}>{meta.text}</Text>
    </View>
  );
}

export function ThoughtRow(props: { text: string }) {
  if (!props.text) return null;
  return (
    <View style={[styles.row, { borderLeftColor: theme.colors.accentDim }]}>
      <Text style={[styles.tag, { color: theme.colors.accentDim }]}>THINKING…</Text>
      <Text style={[styles.text, { fontStyle: 'italic' }]}>{props.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderLeftWidth: 3,
    paddingLeft: theme.spacing(2.5),
    paddingVertical: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
  },
  tag: {
    fontFamily: theme.font.mono,
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 2,
  },
  text: {
    color: theme.colors.text,
    fontSize: theme.font.size.sm,
    lineHeight: 18,
  },
});
