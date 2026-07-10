// Bubble-style chat rows for the Assistant screen: operator turns right,
// WildPal turns left (markdown-rendered), system/process rows centered.
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { MarkdownText } from './Markdown';
import { theme } from '../theme';

export type BubbleRole = 'user' | 'assistant' | 'system';
export type BubbleTone = 'info' | 'warn' | 'danger';

export function ChatBubble(props: {
  role: BubbleRole;
  text?: string;
  markdown?: boolean;
  imageUri?: string;
  meta?: string;
  tone?: BubbleTone;
  pending?: boolean;
}) {
  const { role } = props;

  if (role === 'system') {
    const color =
      props.tone === 'danger'
        ? theme.colors.red
        : props.tone === 'warn'
          ? theme.colors.amber
          : theme.colors.textDim;
    return (
      <View style={styles.systemRow}>
        <View style={[styles.systemPill, { borderColor: `${color}45` }]}>
          <Text style={[styles.systemText, { color }]}>{props.text}</Text>
        </View>
      </View>
    );
  }

  const isUser = role === 'user';
  return (
    <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
        {props.imageUri ? (
          <Image source={{ uri: props.imageUri }} style={styles.image} resizeMode="cover" />
        ) : null}
        {props.text ? (
          props.markdown ? (
            <MarkdownText tone={isUser ? 'onLight' : 'onDark'}>{props.text}</MarkdownText>
          ) : (
            <Text style={[styles.text, isUser ? styles.textUser : styles.textAssistant]}>
              {props.text}
            </Text>
          )
        ) : null}
        {props.pending ? <Text style={styles.pendingDots}>· · ·</Text> : null}
      </View>
      {props.meta ? (
        <Text style={[styles.meta, isUser ? styles.metaUser : styles.metaAssistant]}>{props.meta}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: theme.spacing(3),
    maxWidth: '86%',
  },
  rowUser: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  rowAssistant: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.spacing(3.5),
    paddingVertical: theme.spacing(2.5),
    borderWidth: 1,
  },
  bubbleUser: {
    backgroundColor: theme.colors.accent,
    borderColor: `${theme.colors.accent}55`,
    borderBottomRightRadius: theme.radius.sm,
  },
  bubbleAssistant: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderSoft,
    borderBottomLeftRadius: theme.radius.sm,
  },
  text: {
    fontSize: theme.font.size.sm,
    lineHeight: 20,
  },
  textUser: {
    color: theme.colors.bgAlt,
    fontWeight: '600',
  },
  textAssistant: {
    color: theme.colors.text,
  },
  pendingDots: {
    color: theme.colors.textMute,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },
  image: {
    width: 220,
    height: 220,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing(2),
    backgroundColor: theme.colors.surfaceMax,
  },
  meta: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: theme.colors.textMute,
    marginTop: 4,
    marginHorizontal: 4,
  },
  metaUser: { textAlign: 'right' },
  metaAssistant: { textAlign: 'left' },
  systemRow: {
    alignItems: 'center',
    marginBottom: theme.spacing(2.5),
  },
  systemPill: {
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(1.25),
    maxWidth: '92%',
  },
  systemText: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});
