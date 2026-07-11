// Tiny UI kit — keeps screens terse and the tactical look consistent.
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { theme } from '../theme';

export function Card(props: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, props.style]}>{props.children}</View>;
}

export function Label(props: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, props.style]}>{props.children}</Text>;
}

export function Body(props: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
  onPress?: () => void;
}) {
  return (
    <Text style={[styles.body, props.style]} onPress={props.onPress}>
      {props.children}
    </Text>
  );
}

export function Mono(props: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.mono, props.style]}>{props.children}</Text>;
}

export function Button(props: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const kind = props.kind ?? 'primary';
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled || props.busy}
      style={({ pressed }) => [
        styles.button,
        kind === 'primary' && styles.buttonPrimary,
        kind === 'ghost' && styles.buttonGhost,
        kind === 'danger' && styles.buttonDanger,
        (props.disabled || props.busy) && styles.buttonDisabled,
        pressed && { opacity: 0.7 },
        props.style,
      ]}
    >
      {props.busy ? (
        <ActivityIndicator color={theme.colors.bg} size="small" />
      ) : (
        <Text
          style={[
            styles.buttonText,
            kind === 'ghost' && { color: theme.colors.text },
          ]}
        >
          {props.title}
        </Text>
      )}
    </Pressable>
  );
}

export function Badge(props: { text: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: props.color }]}>
      <Text style={[styles.badgeText, { color: props.color }]}>{props.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing(3),
    marginBottom: theme.spacing(2),
  },
  label: {
    color: theme.colors.textDim,
    fontSize: theme.font.size.xs,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: theme.spacing(1),
  },
  body: {
    color: theme.colors.text,
    fontSize: theme.font.size.sm,
    lineHeight: 19,
  },
  mono: {
    color: theme.colors.text,
    fontFamily: theme.font.mono,
    fontSize: theme.font.size.xs,
  },
  button: {
    borderRadius: theme.radius.sm,
    paddingVertical: theme.spacing(2.5),
    paddingHorizontal: theme.spacing(4),
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: { backgroundColor: theme.colors.accent },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  buttonDanger: { backgroundColor: theme.colors.red },
  buttonDisabled: { opacity: 0.4 },
  buttonText: {
    color: theme.colors.bg,
    fontWeight: '700',
    fontSize: theme.font.size.sm,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(2),
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: theme.font.size.xs, fontWeight: '700', letterSpacing: 0.5 },
});
