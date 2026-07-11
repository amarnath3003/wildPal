// Home: telemetry dashboard + on-device model management + Gemini API key.
// Functional-minimal — instructions.md Phase 3 polishes this into the
// apex-survival tactical dashboard look.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { getGeminiApiKey, setGeminiApiKey } from '../config';
import { MODEL_CATALOG } from '../llm/catalog';
import { useModelManager } from '../llm/manager';
import { recommendedModel, deviceRamGb } from '../llm/modelSelect';
import { useEnvironment } from '../hooks/useEnvironment';
import { formatEnv } from '../agent/promptBuilder';
import { Badge, Body, Button, Card, Label, Mono } from '../components/ui';
import { theme } from '../theme';

export function HomeScreen() {
  const env = useEnvironment();
  const manager = useModelManager();
  const [apiKey, setApiKey] = useState('');
  const [keySaved, setKeySaved] = useState(false);
  const recommended = recommendedModel();

  useEffect(() => {
    void getGeminiApiKey().then(key => {
      if (key) setKeySaved(true);
    });
  }, []);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.inner}>
      <Card>
        <Label>Environment</Label>
        <Mono>{env ? formatEnv(env) : 'Reading sensors…'}</Mono>
      </Card>

      <Card>
        <Label>On-device brain (offline)</Label>
        <Body>
          Device RAM: {deviceRamGb().toFixed(1)} GB → recommended: {recommended.name}{' '}
          {recommended.quant}
        </Body>
        {MODEL_CATALOG.map(model => {
          const state = manager.states[model.id];
          const isRecommended = model.id === recommended.id;
          return (
            <View key={model.id} style={styles.modelRow}>
              <View style={styles.flex1}>
                <Body>
                  {model.name} {model.quant}
                </Body>
                <View style={styles.badges}>
                  {isRecommended && <Badge text="RECOMMENDED" color={theme.colors.accent} />}
                  <Badge
                    text={
                      state?.status === 'ready'
                        ? 'DOWNLOADED'
                        : state?.status === 'downloading'
                          ? `${Math.round((state?.progress ?? 0) * 100)}%`
                          : 'NOT DOWNLOADED'
                    }
                    color={state?.status === 'ready' ? theme.colors.accent : theme.colors.textDim}
                  />
                </View>
              </View>
              {state?.status === 'none' && (
                <Button title="GET" onPress={() => void manager.download(model)} />
              )}
              {state?.status === 'downloading' && (
                <Button title="STOP" kind="ghost" onPress={() => manager.cancel(model.id)} />
              )}
            </View>
          );
        })}
      </Card>

      <Card>
        <Label>Gemini API key (online Live sessions)</Label>
        {keySaved && !apiKey ? (
          <Body style={{ color: theme.colors.accent }}>Key configured ✓</Body>
        ) : null}
        <TextInput
          style={styles.input}
          value={apiKey}
          onChangeText={setApiKey}
          placeholder="Paste API key…"
          placeholderTextColor={theme.colors.textDim}
          secureTextEntry
          autoCapitalize="none"
        />
        <Button
          title="SAVE KEY"
          disabled={!apiKey.trim()}
          onPress={() => {
            void setGeminiApiKey(apiKey).then(() => {
              setApiKey('');
              setKeySaved(true);
            });
          }}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { padding: theme.spacing(3) },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(2),
    marginTop: theme.spacing(2.5),
  },
  badges: { flexDirection: 'row', gap: theme.spacing(1.5), marginTop: theme.spacing(1) },
  flex1: { flex: 1 },
  input: {
    backgroundColor: theme.colors.surfaceAlt,
    borderColor: theme.colors.border,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    marginVertical: theme.spacing(2),
    fontSize: theme.font.size.sm,
  },
});
