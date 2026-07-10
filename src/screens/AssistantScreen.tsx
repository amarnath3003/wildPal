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
import { engine } from '../llm/engine';
import type { LedgerEvent } from '../agent/types';
import { Badge, Body, Button, Card } from '../components/ui';
import { ThoughtRow, TimelineRow } from '../components/Timeline';
import { ChatBubble } from '../components/ChatBubble';
import { CameraCapture, type CapturedPhoto } from '../components/CameraCapture';
import { theme } from '../theme';

interface PhotoExchange {
  id: string;
  at: number;
  uri: string;
  status: 'analyzing' | 'done' | 'unavailable' | 'error';
  analysis: string | null;
}

const PHOTO_PROMPT =
  'Describe what you see in this photo, focusing on anything medically or safety-relevant for someone in the wilderness.';

export function AssistantScreen() {
  const online = useConnectivity();
  const agent = useAgent();
  const live = useLive();
  const [inputText, setInputText] = useState('');
  const [liveMode, setLiveMode] = useState<LiveMode>('assist');
  const [showCamera, setShowCamera] = useState(false);
  const [photos, setPhotos] = useState<PhotoExchange[]>([]);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const scrollRef = useRef<ScrollView>(null);

  const liveActive = live.state === 'live' || live.state === 'connecting';
  const showCameraStream = liveActive && live.mode === 'assist';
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
  }, [agent.mission.events.length, agent.liveThought, live.transcript.length, photos]);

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

  const openCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) return;
    }
    setShowCamera(true);
  };

  const analyzePhoto = async (id: string, uri: string) => {
    if (!engine.activeModelId || !engine.hasVision || engine.isGenerating) {
      setPhotos(prev => prev.map(p => (p.id === id ? { ...p, status: 'unavailable' } : p)));
      return;
    }
    try {
      const result = await engine.generate([{ role: 'user', text: PHOTO_PROMPT }], {
        imagePath: uri,
        maxTokens: 220,
      });
      setPhotos(prev =>
        prev.map(p => (p.id === id ? { ...p, status: 'done', analysis: result.text } : p))
      );
    } catch (err) {
      setPhotos(prev =>
        prev.map(p =>
          p.id === id ? { ...p, status: 'error', analysis: (err as Error).message } : p
        )
      );
    }
  };

  const handleCapture = (photo: CapturedPhoto) => {
    setShowCamera(false);
    const id = `photo-${Date.now()}`;
    setPhotos(prev => [...prev, { id, at: Date.now(), uri: photo.uri, status: 'analyzing', analysis: null }]);

    if (liveActive && live.mode === 'assist') {
      if (photo.base64) live.sendFrame(photo.base64);
      live.sendText('What do you see in this photo? Anything I should be careful about?');
      setPhotos(prev =>
        prev.map(p => (p.id === id ? { ...p, status: 'done', analysis: 'Sent to the live session — see the transcript above.' } : p))
      );
      return;
    }

    void analyzePhoto(id, photo.uri);
  };

  // Free text starts a NEW mission (agentRuntime.startMission), which does not
  // throw just because a mission is already in flight — it silently resets
  // the ledger. So sending must only be allowed when no mission is in flight
  // (idle/finished/aborted/error) or we're routing an explicit reply — never
  // while a mission is running OR sitting interrupted post-relaunch waiting
  // on RESUME/ABORT/APPROVE/DENY.
  const missionIdle =
    agent.mission.phase === 'idle' ||
    agent.mission.phase === 'finished' ||
    agent.mission.phase === 'aborted' ||
    agent.mission.phase === 'error';
  const canSend = liveActive || !!agent.pendingQuestion || missionIdle;
  const inputPlaceholder = liveActive
    ? live.mode === 'translate'
      ? 'Type to interpret...'
      : 'Type to speak into the live session'
    : agent.pendingQuestion
      ? 'Your answer'
      : missionIdle
        ? 'Mission input: storm coming, get me ready'
        : agent.pendingApprovalTool
          ? 'Approve or deny the request above first'
          : agent.busy
            ? 'WildPal is working...'
            : 'Resume or abort the mission above first';

  const handleSend = () => {
    const text = inputText.trim();
    if (!text) return;
    setInputText('');
    if (liveActive) {
      live.sendText(text);
      return;
    }
    if (agent.pendingQuestion) {
      agent.reply(text);
      return;
    }
    void agent.start(text);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.statusBar}>
        <View style={styles.statusDotWrap}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: online ? theme.colors.blue : theme.colors.accentStrong },
            ]}
          />
          <Text style={[styles.statusLabel, { color: online ? theme.colors.blue : theme.colors.accentStrong }]}>
            {online ? (liveActive ? 'LIVE SESSION' : 'ONLINE') : 'OFFLINE'}
          </Text>
        </View>
        <View style={styles.statusBadges}>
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
      </View>

      {showCameraStream ? (
        <View style={styles.cameraStrip}>
          <ChatBubble role="system" text={live.speaking ? 'WildPal speaking - interrupt anytime' : 'Camera streaming to the live session'} />
        </View>
      ) : null}

      <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.scrollInner}>
        {liveActive ? (
          live.transcript.length > 0 ? (
            live.transcript.map((line, i) => (
              <ChatBubble
                key={i}
                role={line.role === 'you' ? 'user' : 'assistant'}
                text={line.text}
                markdown={line.role !== 'you'}
                meta={!line.final ? 'typing...' : undefined}
              />
            ))
          ) : (
            <ChatBubble role="system" text="Live session connected. Start talking, or type below." />
          )
        ) : agent.mission.events.length > 0 ? (
          agent.mission.events.map((event, i) => renderEvent(event, i))
        ) : (
          <ChatBubble
            role="system"
            text={'No active mission yet. Try: "storm is coming and it\'s getting dark, get me ready"'}
          />
        )}

        {!liveActive && agent.mission.phase === 'deciding' ? <ThoughtRow text={agent.liveThought} /> : null}

        {photos.map(photo => (
          <React.Fragment key={photo.id}>
            <ChatBubble role="user" imageUri={photo.uri} />
            {photo.status === 'analyzing' ? (
              <ChatBubble role="assistant" pending />
            ) : photo.status === 'unavailable' ? (
              <ChatBubble
                role="system"
                tone="warn"
                text="On-device vision isn't available on this phone — describe what you see and I'll help from there."
              />
            ) : photo.status === 'error' ? (
              <ChatBubble role="system" tone="danger" text={`Photo analysis failed: ${photo.analysis}`} />
            ) : (
              <ChatBubble role="assistant" markdown text={photo.analysis ?? ''} />
            )}
          </React.Fragment>
        ))}

        {agent.error ? <ChatBubble role="system" tone="danger" text={agent.error} /> : null}

        {!liveActive &&
        !agent.busy &&
        (agent.mission.phase === 'sensing' ||
          agent.mission.phase === 'deciding' ||
          agent.mission.phase === 'acting') ? (
          <Card style={styles.inlineCard}>
            <Body>Mission was interrupted mid-run (app restart or crash).</Body>
            <View style={styles.inlineActions}>
              <Button title="RESUME" onPress={() => void agent.resume()} style={styles.flex1} />
              <Button title="ABORT" kind="ghost" onPress={() => void agent.abort()} style={styles.flex1} />
            </View>
          </Card>
        ) : null}

        {!liveActive &&
        (agent.mission.phase === 'finished' ||
          agent.mission.phase === 'aborted' ||
          agent.mission.phase === 'error') ? (
          <View style={styles.inlineActions}>
            <Button title="NEW MISSION" onPress={() => agent.clear()} style={styles.flex1} />
          </View>
        ) : null}

        {agent.pendingApprovalTool ? (
          <Card style={{ borderColor: `${theme.colors.amber}55` }}>
            <Badge text="APPROVAL REQUIRED" color={theme.colors.amber} />
            <Body style={styles.approvalText}>
              The agent wants to run `{agent.pendingApprovalTool}` before it continues.
            </Body>
            <View style={styles.inlineActions}>
              <Button title="APPROVE" onPress={() => agent.approve(true)} style={styles.flex1} />
              <Button title="DENY" kind="ghost" onPress={() => agent.approve(false)} style={styles.flex1} />
            </View>
          </Card>
        ) : null}
      </ScrollView>

      {showCamera ? <CameraCapture onCapture={handleCapture} onClose={() => setShowCamera(false)} /> : null}

      <View style={styles.controls}>
        {online && !liveActive ? (
          <View style={styles.modeRow}>
            <ModeChip label="ASSIST" active={liveMode === 'assist'} onPress={() => selectMode('assist')} />
            <ModeChip label="TRANSLATE" active={liveMode === 'translate'} onPress={() => selectMode('translate')} />
          </View>
        ) : null}

        <View style={styles.inputRow}>
          <IconButton
            glyph="camera"
            active={showCamera}
            disabled={liveActive && live.mode === 'translate'}
            onPress={() => void openCamera()}
          />
          {online ? (
            <IconButton
              glyph="live"
              active={liveActive}
              tone={liveActive ? 'danger' : 'default'}
              onPress={() => (liveActive ? live.stop() : void startLive(liveMode))}
            />
          ) : null}
          <TextInput
            style={[styles.input, styles.composerInput]}
            value={inputText}
            onChangeText={setInputText}
            placeholder={inputPlaceholder}
            placeholderTextColor={theme.colors.textMute}
            onSubmitEditing={handleSend}
            editable={canSend}
            multiline
          />
          <Button
            title={agent.busy && !liveActive && !agent.pendingQuestion ? '...' : 'SEND'}
            onPress={handleSend}
            busy={agent.busy && !liveActive && !agent.pendingQuestion}
            disabled={!inputText.trim() || !canSend}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function renderEvent(event: LedgerEvent, key: number): React.ReactNode {
  switch (event.type) {
    case 'mission':
      return <ChatBubble key={key} role="user" text={event.text} />;
    case 'user_reply':
      return <ChatBubble key={key} role="user" text={event.text} />;
    case 'ask_user':
      return <ChatBubble key={key} role="assistant" markdown text={event.question} />;
    case 'finish':
      return <ChatBubble key={key} role="assistant" markdown text={event.summary} />;
    default:
      return <TimelineRow key={key} event={event} />;
  }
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

function IconButton(props: {
  glyph: 'camera' | 'live';
  active?: boolean;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  onPress: () => void;
}) {
  const color = props.disabled
    ? theme.colors.textMute
    : props.tone === 'danger'
      ? theme.colors.red
      : props.active
        ? theme.colors.accent
        : theme.colors.text;
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={[
        styles.iconButton,
        props.active ? { borderColor: `${color}66`, backgroundColor: `${color}14` } : null,
        props.disabled ? styles.iconButtonDisabled : null,
      ]}
    >
      {props.glyph === 'camera' ? <CameraGlyph color={color} /> : <LiveGlyph color={color} active={!!props.active} />}
    </Pressable>
  );
}

function CameraGlyph(props: { color: string }) {
  return (
    <View style={styles.glyphWrap}>
      <View style={[styles.cameraBody, { borderColor: props.color }]} />
      <View style={[styles.cameraBump, { backgroundColor: props.color }]} />
      <View style={[styles.cameraLens, { borderColor: props.color }]} />
    </View>
  );
}

function LiveGlyph(props: { color: string; active: boolean }) {
  return (
    <View style={styles.glyphWrap}>
      <View style={[styles.liveRing, { borderColor: props.color, opacity: props.active ? 1 : 0.5 }]} />
      <View style={[styles.liveDot, { backgroundColor: props.color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  statusBar: {
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(3),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSoft,
    gap: theme.spacing(1.5),
  },
  statusDotWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(1.5),
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  statusBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
  },
  detailText: {
    color: theme.colors.textMute,
    fontSize: 11,
  },
  cameraStrip: {
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(2),
  },
  scroll: { flex: 1 },
  scrollInner: { padding: theme.spacing(4), paddingBottom: theme.spacing(6) },
  inlineCard: {
    backgroundColor: theme.colors.surface,
  },
  approvalText: {
    marginTop: theme.spacing(1.5),
  },
  inlineActions: {
    flexDirection: 'row',
    gap: theme.spacing(2),
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(3),
  },
  flex1: { flex: 1 },
  controls: {
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(2.5),
    paddingBottom: theme.spacing(4),
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSoft,
    backgroundColor: theme.colors.bg,
    gap: theme.spacing(2),
  },
  modeRow: {
    flexDirection: 'row',
    gap: theme.spacing(2),
  },
  modeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing(1.75),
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
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing(2),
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
    maxHeight: 96,
  },
  composerInput: {
    flex: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonDisabled: {
    opacity: 0.35,
  },
  glyphWrap: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBody: {
    width: 18,
    height: 13,
    borderRadius: 3,
    borderWidth: 1.6,
  },
  cameraBump: {
    position: 'absolute',
    top: -2,
    left: 5,
    width: 6,
    height: 3,
    borderRadius: 1,
  },
  cameraLens: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    borderWidth: 1.6,
  },
  liveRing: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.6,
  },
  liveDot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
});
