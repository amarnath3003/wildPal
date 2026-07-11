// The one assistant surface, two brains:
//   ONLINE  → Gemini Live session (camera + voice, real-time)
//   OFFLINE → Gemma 4 on-device mission agent (sense→decide→act→check)
// The connectivity watcher in useLive ends cloud sessions on signal loss and
// appends a handoff summary to the shared ledger; missions then continue on
// the local brain — that transition is the demo's hero moment.
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useAgent } from '../hooks/useAgent';
import { useConnectivity } from '../hooks/useEnvironment';
import { useLive } from '../hooks/useLive';
import { LIVE_FRAME_INTERVAL_MS, LIVE_FRAME_QUALITY } from '../config';
import { ThoughtRow, TimelineRow } from '../components/Timeline';
import { Badge, Body, Button, Card, Label } from '../components/ui';
import { theme } from '../theme';

export function AssistantScreen() {
  const online = useConnectivity();
  const agent = useAgent();
  const live = useLive();
  const [missionText, setMissionText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const scrollRef = useRef<ScrollView>(null);

  const liveActive = live.state === 'live' || live.state === 'connecting';

  // Stream camera frames into the Live session.
  useEffect(() => {
    if (live.state !== 'live') return;
    const timer = setInterval(async () => {
      try {
        const photo = await cameraRef.current?.takePictureAsync({
          base64: true,
          quality: LIVE_FRAME_QUALITY,
          skipProcessing: true,
          shutterSound: false,
        });
        if (photo?.base64) live.sendFrame(photo.base64);
      } catch {}
    }, LIVE_FRAME_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [live.state, live]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [agent.mission.events.length, agent.liveThought, live.transcript.length]);

  const startLive = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) return;
    }
    await live.start();
  };

  const startMission = async () => {
    const text = missionText.trim();
    if (!text) return;
    setMissionText('');
    await agent.start(text);
  };

  const sendReply = () => {
    const text = replyText.trim();
    if (!text) return;
    setReplyText('');
    agent.reply(text);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Brain banner */}
      <View
        style={[
          styles.banner,
          { backgroundColor: online ? theme.colors.blue : theme.colors.accentDim },
        ]}
      >
        <Text style={styles.bannerText}>
          {online
            ? liveActive
              ? '☁ LIVE — Gemini sees & hears you'
              : '☁ ONLINE — cloud brain available'
            : '⛰ OFFLINE — Gemma 4 on-device brain'}
        </Text>
        {live.detail ? <Text style={styles.bannerDetail}>{live.detail}</Text> : null}
      </View>

      {/* Live camera view */}
      {liveActive && permission?.granted ? (
        <View style={styles.cameraWrap}>
          <CameraView ref={cameraRef} style={styles.camera} facing="back" animateShutter={false} />
          {live.speaking ? (
            <View style={styles.speakingPill}>
              <Text style={styles.speakingText}>WildPal is speaking — talk to interrupt</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.scrollInner}>
        {/* Live transcript */}
        {liveActive &&
          live.transcript.map((line, i) => (
            <View key={i} style={styles.transcriptRow}>
              <Text
                style={[
                  styles.transcriptRole,
                  { color: line.role === 'you' ? theme.colors.blue : theme.colors.accent },
                ]}
              >
                {line.role === 'you' ? 'YOU' : 'WILDPAL'}
              </Text>
              <Body>{line.text}</Body>
            </View>
          ))}

        {/* Resume banner */}
        {!liveActive && agent.mission.phase !== 'idle' && agent.mission.mission && (
          <Card style={{ borderColor: theme.colors.accentDim }}>
            <Label>Mission</Label>
            <Body>{agent.mission.mission}</Body>
            <View style={styles.rowGap}>
              <Badge text={agent.mission.phase.toUpperCase()} color={theme.colors.accent} />
              <Badge text={`step ${agent.mission.iteration}`} color={theme.colors.textDim} />
            </View>
            {!agent.busy &&
              (agent.mission.phase === 'sensing' ||
                agent.mission.phase === 'deciding' ||
                agent.mission.phase === 'acting') && (
                <Button title="RESUME MISSION" onPress={() => void agent.resume()} />
              )}
          </Card>
        )}

        {/* Mission timeline */}
        {!liveActive && agent.mission.events.map((event, i) => <TimelineRow key={i} event={event} />)}
        {!liveActive && agent.mission.phase === 'deciding' && <ThoughtRow text={agent.liveThought} />}

        {/* Approval gate */}
        {agent.pendingApprovalTool && (
          <Card style={{ borderColor: theme.colors.amber }}>
            <Label style={{ color: theme.colors.amber }}>Approval required</Label>
            <Body>The agent wants to run: {agent.pendingApprovalTool}</Body>
            <View style={styles.rowGap}>
              <Button title="APPROVE" onPress={() => agent.approve(true)} style={styles.flex1} />
              <Button
                title="DENY"
                kind="ghost"
                onPress={() => agent.approve(false)}
                style={styles.flex1}
              />
            </View>
          </Card>
        )}

        {/* Agent question */}
        {agent.pendingQuestion && (
          <Card style={{ borderColor: theme.colors.blue }}>
            <Label style={{ color: theme.colors.blue }}>WildPal asks</Label>
            <Body>{agent.pendingQuestion}</Body>
            <TextInput
              style={styles.input}
              value={replyText}
              onChangeText={setReplyText}
              placeholder="Your answer…"
              placeholderTextColor={theme.colors.textDim}
              onSubmitEditing={sendReply}
            />
            <Button title="REPLY" onPress={sendReply} />
          </Card>
        )}
      </ScrollView>

      {/* Bottom controls */}
      <View style={styles.controls}>
        {online && !liveActive && (
          <Button title="● GO LIVE (camera + voice)" onPress={() => void startLive()} />
        )}
        {liveActive && <Button title="■ END LIVE" kind="danger" onPress={live.stop} />}
        {!liveActive && (
          <View style={styles.missionRow}>
            <TextInput
              style={[styles.input, styles.flex1, { marginBottom: 0 }]}
              value={missionText}
              onChangeText={setMissionText}
              placeholder='Mission… e.g. "storm is coming, get me ready"'
              placeholderTextColor={theme.colors.textDim}
              onSubmitEditing={() => void startMission()}
              editable={!agent.busy}
            />
            <Button
              title="RUN"
              onPress={() => void startMission()}
              busy={agent.busy}
              disabled={!missionText.trim()}
            />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  banner: {
    paddingVertical: theme.spacing(1.5),
    paddingHorizontal: theme.spacing(3),
  },
  bannerText: { color: theme.colors.bg, fontWeight: '700', fontSize: theme.font.size.sm },
  bannerDetail: { color: theme.colors.bg, fontSize: theme.font.size.xs, opacity: 0.85 },
  cameraWrap: { height: 220 },
  camera: { flex: 1 },
  speakingPill: {
    position: 'absolute',
    bottom: theme.spacing(2),
    alignSelf: 'center',
    backgroundColor: '#000a',
    borderRadius: 999,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(1),
  },
  speakingText: { color: theme.colors.accent, fontSize: theme.font.size.xs },
  scroll: { flex: 1 },
  scrollInner: { padding: theme.spacing(3) },
  transcriptRow: { marginBottom: theme.spacing(2) },
  transcriptRole: { fontFamily: theme.font.mono, fontSize: 10, letterSpacing: 1 },
  controls: {
    padding: theme.spacing(3),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: theme.spacing(2),
  },
  missionRow: { flexDirection: 'row', gap: theme.spacing(2), alignItems: 'center' },
  rowGap: { flexDirection: 'row', gap: theme.spacing(2), marginTop: theme.spacing(2) },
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
