// Full-screen photo capture overlay for the chat's camera button. Reuses the
// already-linked expo-camera module (same one Live uses) — no new native dep.
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { theme } from '../theme';

export interface CapturedPhoto {
  uri: string;
  base64: string | null;
}

export function CameraCapture(props: {
  onCapture: (photo: CapturedPhoto) => void;
  onClose: () => void;
}) {
  const ref = useRef<CameraView>(null);
  const [busy, setBusy] = useState(false);

  const shoot = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const photo = await ref.current?.takePictureAsync({
        quality: 0.6,
        skipProcessing: true,
        base64: true,
      });
      if (photo?.uri) props.onCapture({ uri: photo.uri, base64: photo.base64 ?? null });
      else props.onClose();
    } catch {
      props.onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <CameraView ref={ref} style={styles.camera} facing="back" animateShutter={false} />
      <View style={styles.controls}>
        <Pressable onPress={props.onClose} style={styles.sideButton} hitSlop={12}>
          <Text style={styles.sideButtonText}>CANCEL</Text>
        </Pressable>
        <Pressable onPress={shoot} disabled={busy} style={styles.shutterOuter}>
          <View style={[styles.shutterInner, busy && styles.shutterInnerBusy]} />
        </Pressable>
        <View style={styles.sideButton} />
      </View>
      <Text style={styles.hint}>Photo attaches to the chat for analysis</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000',
    zIndex: 20,
  },
  camera: { flex: 1 },
  controls: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: theme.spacing(8),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing(6),
  },
  sideButton: {
    minWidth: 64,
  },
  sideButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ffffff',
  },
  shutterInnerBusy: {
    backgroundColor: theme.colors.textMute,
  },
  hint: {
    position: 'absolute',
    top: theme.spacing(6),
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    opacity: 0.85,
  },
});
