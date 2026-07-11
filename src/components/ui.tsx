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

export function Title(props: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.title, props.style]}>{props.children}</Text>;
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
        <ActivityIndicator
          color={kind === 'ghost' ? theme.colors.text : theme.colors.bgAlt}
          size="small"
        />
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
    <View style={[styles.badge, { borderColor: props.color, backgroundColor: `${props.color}14` }]}>
      <Text style={[styles.badgeText, { color: props.color }]}>{props.text}</Text>
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surfaceHi,
    borderColor: theme.colors.borderSoft,
    borderWidth: 1,
    borderRadius: theme.radius.lg,
    padding: theme.spacing(4),
    marginBottom: theme.spacing(3),
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.font.size.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  label: {
    color: theme.colors.textDim,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    marginBottom: theme.spacing(1.5),
  },
  body: {
    color: theme.colors.text,
    fontSize: theme.font.size.sm,
    lineHeight: 20,
  },
  mono: {
    color: theme.colors.text,
    fontFamily: theme.font.mono,
    fontSize: theme.font.size.xs,
    fontVariant: ['tabular-nums'],
  },
  button: {
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing(2.5),
    paddingHorizontal: theme.spacing(4),
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  buttonPrimary: { backgroundColor: theme.colors.accent },
  buttonGhost: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },
  buttonDanger: { backgroundColor: theme.colors.red },
  buttonDisabled: { opacity: 0.4 },
  buttonText: {
    color: theme.colors.bgAlt,
    fontWeight: '800',
    fontSize: theme.font.size.sm,
    letterSpacing: 0.6,
  },
  badge: {
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing(2.25),
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.7 },
  divider: {
    height: 1,
    backgroundColor: theme.colors.borderSoft,
    marginVertical: theme.spacing(3),
  },
});
