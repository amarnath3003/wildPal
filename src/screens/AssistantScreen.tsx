import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LIVE_FRAME_INTERVAL_MS, LIVE_FRAME_QUALITY } from '../config';
import { useAgent } from '../hooks/useAgent';
import { useConnectivity } from '../hooks/useEnvironment';
import { useLive, type LiveMode } from '../hooks/useLive';
import { Badge, Body, Button, Card, Divider, Label, Title } from '../components/ui';
import { ThoughtRow, TimelineRow } from '../components/Timeline';
import { theme } from '../theme';

export function AssistantScreen() {
  const online = useConnectivity();
  const agent = useAgent();
  const live = useLive();
  const [missionText, setMissionText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [liveMode, setLiveMode] = useState<LiveMode>('assist');
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const scrollRef = useRef<ScrollView>(null);

  const liveActive = live.state === 'live' || live.state === 'connecting';
  const showCamera = liveActive && live.mode === 'assist';
  const phase = agent.mission.phase.toUpperCase();

  useEffect(() => {
    // Camera frames only feed the assist model; translate is voice-only.
    if (live.state !== 'live' || live.mode !== 'assist') return;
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
  }, [live.state, live.mode, live]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [agent.mission.events.length, agent.liveThought, live.transcript.length]);

  const startLive = async (mode: LiveMode) => {
    if (mode === 'assist' && !permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) return;
    }
    setLiveMode(mode);
    await live.start(mode);
  };

  const selectMode = (mode: LiveMode) => {
    setLiveMode(mode);
    if (liveActive) void startLive(mode); // reconnect the live session in the new mode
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
      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.scrollInner}>
        <Card style={[styles.heroCard, { borderColor: online ? `${theme.colors.blue}35` : `${theme.colors.accentStrong}35` }]}>
          <Label>Inference Engine</Label>
          <Title style={styles.heroTitle}>{online ? 'Cloud and Camera Ready' : 'Local Mission Brain Active'}</Title>
          <Body style={styles.heroCopy}>
            {online
              ? liveActive
                ? 'Gemini Live is seeing and hearing the field feed right now.'
                : 'Signal is present. Launch the live session or keep working locally.'
              : 'Signal dropped or is unavailable. WildPal is continuing from the persisted ledger.'}
          </Body>
          <View style={styles.badgeRow}>
            <Badge text={online ? (liveActive ? 'LIVE SESSION' : 'ONLINE') : 'OFFLINE'} color={online ? theme.colors.blue : theme.colors.accentStrong} />
            {liveActive && live.mode === 'translate' ? (
              <Badge text="TRANSLATE" color={theme.colors.amber} />
            ) : null}
            <Badge text={`PHASE ${phase}`} color={theme.colors.accent} />
            <Badge
              text={
                agent.readiness === 'ready'
                  ? 'MODEL READY'
                  : agent.readiness === 'loading'
                    ? `LOADING ${Math.round(agent.loadProgress * 100)}%`
                    : 'MODEL MISSING'
              }
              color={
                agent.readiness === 'ready'
                  ? theme.colors.accentStrong
                  : agent.readiness === 'loading'
                    ? theme.colors.amber
                    : theme.colors.red
              }
            />
          </View>
          {live.detail ? <Text style={styles.detailText}>{live.detail}</Text> : null}
        </Card>

        {showCamera ? (
          <Card style={styles.cameraCard}>
            <Label>Live Visual Feed</Label>
            {permission?.granted ? (
              <View style={styles.cameraWrap}>
                <CameraView ref={cameraRef} style={styles.camera} facing="back" animateShutter={false} />
                <View style={styles.cameraOverlay}>
                  <Text style={styles.cameraOverlayText}>
                    {live.speaking ? 'WildPal speaking - interrupt anytime' : 'Camera streaming'}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.cameraPlaceholder}>
                <Text style={styles.cameraPlaceholderTitle}>Camera permission required</Text>
                <Text style={styles.cameraPlaceholderBody}>
                  Allow camera access to send live field frames into Gemini Live.
                </Text>
              </View>
            )}
          </Card>
        ) : null}

        {liveActive && live.mode === 'translate' ? (
          <Card style={styles.cameraCard}>
            <Label>Live Translate</Label>
            <Title style={styles.sectionTitle}>Two-way voice interpreter</Title>
            <Body style={styles.heroCopy}>
              Speak English or the other language — WildPal interprets both directions out loud. No camera feed in this mode.
            </Body>
          </Card>
        ) : null}

        <Card>
          <Label>{liveActive ? 'Live Transcript' : 'Mission Ledger'}</Label>
          <Title style={styles.sectionTitle}>{liveActive ? 'Voice exchange' : 'Sense -> Decide -> Act'}</Title>
          <Divider />
          {liveActive ? (
            live.transcript.length > 0 ? (
              live.transcript.map((line, i) => (
                <View key={i} style={[styles.chatRow, line.role === 'you' ? styles.chatUser : styles.chatAssistant]}>
                  <Text style={[styles.chatRole, { color: line.role === 'you' ? theme.colors.textMute : theme.colors.accent }]}>
                    {line.role === 'you' ? 'OPERATOR' : 'WILDPAL'}
                  </Text>
                  <Text style={[styles.chatText, line.role === 'you' ? styles.chatTextUser : null]}>
                    {line.text}
                  </Text>
                </View>
              ))
            ) : (
              <Body style={styles.emptyText}>Open the live session to start the cloud transcript.</Body>
            )
          ) : (
            <>
              {agent.mission.mission ? (
                <View style={styles.missionHeader}>
                  <Text style={styles.missionTitle}>{agent.mission.mission}</Text>
                  <Text style={styles.missionMeta}>Iteration {agent.mission.iteration}</Text>
                </View>
              ) : null}
              {agent.mission.events.length > 0 ? (
                agent.mission.events.map((event, i) => <TimelineRow key={i} event={event} />)
              ) : (
                <View>
                  <Body style={styles.emptyText}>
                    No active mission yet. Describe a situation and the on-device agent will sense, plan, and act.
                  </Body>
                  <Text style={styles.hintText}>Try: “storm is coming and it's getting dark, get me ready”</Text>
                </View>
              )}
              {agent.mission.phase === 'deciding' ? <ThoughtRow text={agent.liveThought} /> : null}
            </>
          )}
        </Card>

        {!liveActive && agent.mission.phase !== 'idle' && (
          <Card>
            <Label>Mission Control</Label>
            <View style={styles.badgeRow}>
              <Badge text={`STATE ${phase}`} color={theme.colors.accentStrong} />
              <Badge text={`EVENTS ${agent.mission.events.length}`} color={theme.colors.textDim} />
            </View>
            {!agent.busy &&
            (agent.mission.phase === 'sensing' ||
              agent.mission.phase === 'deciding' ||
              agent.mission.phase === 'acting') ? (
              <View style={styles.inlineActions}>
                <Button title="RESUME" onPress={() => void agent.resume()} style={styles.flex1} />
                <Button title="ABORT" kind="ghost" onPress={() => void agent.abort()} style={styles.flex1} />
              </View>
            ) : null}
            {agent.mission.phase === 'finished' ||
            agent.mission.phase === 'aborted' ||
            agent.mission.phase === 'error' ? (
              <View style={styles.inlineActions}>
                <Button title="NEW MISSION" onPress={() => agent.clear()} style={styles.flex1} />
              </View>
            ) : null}
          </Card>
        )}

        {agent.pendingApprovalTool ? (
          <Card style={{ borderColor: `${theme.colors.amber}55` }}>
            <Label style={{ color: theme.colors.amber }}>Approval Required</Label>
            <Title style={styles.sectionTitle}>Human confirmation gate</Title>
            <Body>The agent wants to run `{agent.pendingApprovalTool}` before it continues.</Body>
            <View style={styles.inlineActions}>
              <Button title="APPROVE" onPress={() => agent.approve(true)} style={styles.flex1} />
              <Button title="DENY" kind="ghost" onPress={() => agent.approve(false)} style={styles.flex1} />
            </View>
          </Card>
        ) : null}

        {agent.pendingQuestion ? (
          <Card style={{ borderColor: `${theme.colors.blue}55` }}>
            <Label style={{ color: theme.colors.blue }}>WildPal asks</Label>
            <Body>{agent.pendingQuestion}</Body>
            <TextInput
              style={styles.input}
              value={replyText}
              onChangeText={setReplyText}
              placeholder="Your answer"
              placeholderTextColor={theme.colors.textMute}
              onSubmitEditing={sendReply}
            />
            <Button title="SEND REPLY" onPress={sendReply} />
          </Card>
        ) : null}
      </ScrollView>

      <View style={styles.controls}>
        {online ? (
          <View style={styles.modeRow}>
            <ModeChip label="ASSIST" active={liveMode === 'assist'} onPress={() => selectMode('assist')} />
            <ModeChip label="TRANSLATE" active={liveMode === 'translate'} onPress={() => selectMode('translate')} />
          </View>
        ) : null}
        {online && !liveActive ? (
          <Button title="GO LIVE" onPress={() => void startLive(liveMode)} />
        ) : null}
        {liveActive ? <Button title="END LIVE" kind="danger" onPress={live.stop} /> : null}
        {!liveActive ? (
          <View style={styles.missionComposer}>
            <TextInput
              style={[styles.input, styles.composerInput]}
              value={missionText}
              onChangeText={setMissionText}
              placeholder="Mission input: storm coming, get me ready"
              placeholderTextColor={theme.colors.textMute}
              onSubmitEditing={() => void startMission()}
              editable={!agent.busy}
            />
            <Button
              title={agent.busy ? 'WORKING' : 'RUN'}
              onPress={() => void startMission()}
              busy={agent.busy}
              disabled={!missionText.trim()}
            />
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

function ModeChip(props: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={props.onPress}
      style={[styles.modeChip, props.active ? styles.modeChipActive : null]}
    >
      <Text style={[styles.modeChipText, props.active ? styles.modeChipTextActive : null]}>
        {props.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { flex: 1 },
  scrollInner: { padding: theme.spacing(4), paddingBottom: theme.spacing(6) },
  heroCard: {
    backgroundColor: theme.colors.surface,
  },
  heroTitle: {
    fontSize: theme.font.size.xl,
    marginBottom: theme.spacing(1.5),
  },
  heroCopy: {
    color: theme.colors.textDim,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
  },
  detailText: {
    color: theme.colors.textMute,
    fontSize: 12,
    marginTop: theme.spacing(3),
  },
  cameraCard: {
    backgroundColor: theme.colors.surface,
  },
  cameraWrap: {
    height: 240,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginTop: theme.spacing(1),
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },
  camera: { flex: 1 },
  cameraOverlay: {
    position: 'absolute',
    left: theme.spacing(3),
    right: theme.spacing(3),
    bottom: theme.spacing(3),
    backgroundColor: 'rgba(14, 14, 14, 0.78)',
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
  },
  cameraOverlayText: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  cameraPlaceholder: {
    marginTop: theme.spacing(1),
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing(5),
    minHeight: 180,
    justifyContent: 'center',
  },
  cameraPlaceholderTitle: {
    color: theme.colors.text,
    fontSize: theme.font.size.lg,
    fontWeight: '800',
  },
  cameraPlaceholderBody: {
    color: theme.colors.textDim,
    marginTop: theme.spacing(2),
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: theme.font.size.lg,
  },
  missionHeader: {
    marginBottom: theme.spacing(3),
  },
  missionTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  missionMeta: {
    color: theme.colors.textMute,
    fontFamily: theme.font.mono,
    fontSize: 11,
  },
  chatRow: {
    marginBottom: theme.spacing(2.5),
    padding: theme.spacing(3),
    borderRadius: theme.radius.lg,
    borderWidth: 1,
  },
  chatUser: {
    backgroundColor: theme.colors.accent,
    borderColor: `${theme.colors.accent}55`,
  },
  chatAssistant: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderSoft,
  },
  chatRole: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  chatText: {
    color: theme.colors.text,
    lineHeight: 20,
    fontSize: theme.font.size.sm,
  },
  chatTextUser: {
    color: theme.colors.bgAlt,
    fontWeight: '600',
  },
  emptyText: {
    color: theme.colors.textDim,
  },
  hintText: {
    color: theme.colors.accent,
    fontSize: 13,
    fontStyle: 'italic',
    marginTop: theme.spacing(2),
    lineHeight: 19,
  },
  inlineActions: {
    flexDirection: 'row',
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
  },
  flex1: { flex: 1 },
  controls: {
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(3),
    paddingBottom: theme.spacing(4),
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSoft,
    backgroundColor: theme.colors.bg,
    gap: theme.spacing(2),
  },
  missionComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(2),
  },
  modeRow: {
    flexDirection: 'row',
    gap: theme.spacing(2),
  },
  modeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing(2),
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    backgroundColor: theme.colors.surface,
  },
  modeChipActive: {
    backgroundColor: theme.colors.accent,
    borderColor: `${theme.colors.accent}55`,
  },
  modeChipText: {
    color: theme.colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  modeChipTextActive: {
    color: theme.colors.bgAlt,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderSoft,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    fontSize: theme.font.size.sm,
  },
  composerInput: {
    flex: 1,
  },
});
