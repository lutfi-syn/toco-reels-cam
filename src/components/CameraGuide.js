import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { Accelerometer } from 'expo-sensors';
import * as Haptics from 'expo-haptics';

const ARROW_ICONS = {
  FORWARD: '↑ İLERİ YÜRÜ',
  BACKWARD: '↓ GERİ ÇEKİL',
  PAN_RIGHT: '→ YAVAŞÇA SAĞA TARA',
  PAN_LEFT: '← YAVAŞÇA SOLA TARA',
  TILT_UP: '↗ AŞAĞIDAN YUKARI KALDIR',
};

const ZOOM_STEPS = [
  { label: '0.6x GENİŞ', value: 0 },
  { label: '1.0x ANA', value: 0.12 },
  { label: '2.0x ZOOM', value: 0.3 },
];

export default function CameraGuide({ scenario, portfolioName, onExit }) {
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();
  const [mediaPerm, requestMediaPerm] = MediaLibrary.usePermissions();

  const [stepIndex, setStepIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [timer, setTimer] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [lenses, setLenses] = useState([]);
  const [lensIndex, setLensIndex] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, z: 0 });

  const cameraRef = useRef(null);
  const timerRef = useRef(null);
  const currentStep = scenario.steps[stepIndex];
  const currentZoomPreset = ZOOM_STEPS[zoomIndex] || ZOOM_STEPS[0];

  useEffect(() => {
    (async () => {
      if (!camPerm?.granted) await requestCamPerm();
      if (!micPerm?.granted) await requestMicPerm();
      if (!mediaPerm?.granted) await requestMediaPerm();
    })();
  }, []);

  const handleCameraReady = async () => {
    setIsCameraReady(true);
    try {
      if (cameraRef.current?.getAvailableLensesAsync) {
        const list = await cameraRef.current.getAvailableLensesAsync('back');
        if (Array.isArray(list) && list.length > 0) {
          setLenses(list);
          const wideIdx = list.findIndex((item) =>
            /ultra|wide|0\.5|0\.6/i.test(JSON.stringify(item))
          );
          if (wideIdx >= 0) {
            setLensIndex(wideIdx);
          }
        }
      }
    } catch (_) {
      // Lens listesi desteklenmiyorsa standart geçiş aktif kalır
    }
  };

  const handleCycleView = () => {
    if (isRecording) return;
    if (lenses.length > 1) {
      setLensIndex((prev) => (prev + 1) % lenses.length);
      setZoomIndex(0);
      return;
    }
    setZoomIndex((prev) => (prev + 1) % ZOOM_STEPS.length);
  };

  useEffect(() => {
    Accelerometer.setUpdateInterval(120);
    const sub = Accelerometer.addListener(({ x, z }) => {
      setTilt({ x, z });
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (isRecording) {
      setTimer(0);
      timerRef.current = setInterval(() => {
        setTimer((prev) => {
          const next = prev + 1;
          if (next === currentStep.duration) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
          return next;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isRecording, currentStep.duration]);

  const isLevel = Math.abs(tilt.x) < 0.25 && Math.abs(tilt.z) < 0.38;

  const saveToAlbum = async (uri) => {
    if (!uri) return;
    const asset = await MediaLibrary.createAssetAsync(uri);
    const albumName = `TOCO_${portfolioName || 'Reels'}`;
    const album = await MediaLibrary.getAlbumAsync(albumName);
    if (!album) {
      await MediaLibrary.createAlbumAsync(albumName, asset, false);
    } else {
      await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
    }
  };

  const handleVideoToggle = async () => {
    if (!cameraRef.current || !isCameraReady) {
      Alert.alert('Kamera Hazırlanıyor', 'Kamera önizlemesi henüz hazır değil.');
      return;
    }

    if (isRecording) {
      try {
        cameraRef.current.stopRecording();
      } catch (_) {
        setIsRecording(false);
      }
      return;
    }

    try {
      if (!micPerm?.granted) {
        await requestMicPerm();
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsRecording(true);

      const video = await cameraRef.current.recordAsync({ maxDuration: 15 });
      setIsRecording(false);

      if (video?.uri) {
        await saveToAlbum(video.uri);
        if (stepIndex < scenario.steps.length - 1) {
          setStepIndex((prev) => prev + 1);
        } else {
          Alert.alert('Çekim Tamamlandı', 'Tüm Reels klipleri galeriye kaydedildi.');
          onExit();
        }
      }
    } catch (e) {
      setIsRecording(false);
      Alert.alert('Kayıt Hatası', e?.message || 'Video kaydı başlatılamadı.');
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current || !isCameraReady || isRecording) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
      if (photo?.uri) {
        await saveToAlbum(photo.uri);
        Alert.alert('Kare Kaydedildi', `${currentStep.title} fotoğrafı albüme eklendi.`);
      }
    } catch (e) {
      Alert.alert('Fotoğraf Hatası', e?.message || 'Fotoğraf çekilemedi.');
    }
  };

  if (!camPerm?.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Kamera izni gerekli</Text>
        <TouchableOpacity style={styles.btnPrimary} onPress={requestCamPerm}>
          <Text style={styles.btnText}>İzin Ver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const activeLensId = lenses[lensIndex]?.id;
  const buttonLabel =
    lenses.length > 1
      ? `LENS ${lensIndex + 1}/${lenses.length}`
      : currentZoomPreset.label;

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="back"
        mode="video"
        zoom={currentZoomPreset.value}
        selectedLens={activeLensId}
        onCameraReady={handleCameraReady}
        autofocus="on"
      >
        <View style={styles.topBar}>
          <TouchableOpacity onPress={onExit} style={styles.closeBtn}>
            <Text style={styles.closeText}>✕ Çık</Text>
          </TouchableOpacity>
          <View style={styles.stepBadge}>
            <Text style={styles.stepTitle}>{currentStep.title}</Text>
            <Text style={styles.stepSub}>
              Adım {stepIndex + 1}/{scenario.steps.length} • Hedef: {currentStep.duration} sn
            </Text>
          </View>
          <TouchableOpacity style={styles.zoomBtn} onPress={handleCycleView}>
            <Text style={styles.zoomText}>{buttonLabel}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.guideOverlay}>
          <View style={[styles.levelLine, { borderColor: isLevel ? '#22c55e' : '#ef4444' }]}>
            <Text style={[styles.levelStatus, { color: isLevel ? '#22c55e' : '#ef4444' }]}>
              {isLevel ? '● KADRAJ DİK (HAZIR)' : '▲ TELEFONU DİK TUTUN'}
            </Text>
          </View>

          <View style={styles.arrowBox}>
            <Text style={styles.arrowText}>{ARROW_ICONS[currentStep.arrow]}</Text>
            <Text style={styles.tipText}>{currentStep.tip}</Text>
          </View>

          {isRecording && (
            <View style={[styles.recBadge, timer >= currentStep.duration && { backgroundColor: '#16a34a' }]}>
              <Text style={styles.recText}>
                ● KAYIT: {timer} sn / {currentStep.duration} sn {timer >= currentStep.duration ? '(SÜRE DOLDU)' : ''}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.photoBtn} onPress={handleTakePhoto}>
            <Text style={styles.controlLabel}>FOTO</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.recordBtn, isRecording && styles.recordBtnActive]}
            onPress={handleVideoToggle}
          >
            <View style={isRecording ? styles.stopSquare : styles.recordCircle} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.nextBtn}
            onPress={() => setStepIndex((prev) => (prev + 1) % scenario.steps.length)}
          >
            <Text style={styles.controlLabel}>ATLA ⏭</Text>
          </TouchableOpacity>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1, justifyContent: 'space-between' },
  center: { flex: 1, backgroundColor: '#0a0a0a', justifyContent: 'center', alignItems: 'center' },
  text: { color: '#fff', marginBottom: 16, fontSize: 16 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingBottom: 12,
  },
  closeBtn: { padding: 8, backgroundColor: '#1f1f1f', borderRadius: 8 },
  closeText: { color: '#fff', fontWeight: '700' },
  stepBadge: { alignItems: 'center', flex: 1, marginHorizontal: 8 },
  stepTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  stepSub: { color: '#fca5a5', fontSize: 12, marginTop: 2 },
  zoomBtn: { padding: 8, backgroundColor: '#7f1d1d', borderRadius: 8 },
  zoomText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  guideOverlay: { alignItems: 'center', paddingHorizontal: 20 },
  levelLine: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    marginBottom: 20,
  },
  levelStatus: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  arrowBox: {
    backgroundColor: 'rgba(127, 29, 29, 0.88)',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    width: '100%',
  },
  arrowText: { color: '#fff', fontSize: 22, fontWeight: '900', marginBottom: 6 },
  tipText: { color: '#f3f4f6', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  recBadge: {
    marginTop: 14,
    backgroundColor: '#dc2626',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  recText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: 36,
    paddingTop: 16,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  photoBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1f1f1f',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#525252',
  },
  nextBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1f1f1f',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#525252',
  },
  controlLabel: { color: '#fff', fontSize: 11, fontWeight: '800' },
  recordBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordBtnActive: { borderColor: '#ef4444' },
  recordCircle: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#991b1b' },
  stopSquare: { width: 28, height: 28, borderRadius: 4, backgroundColor: '#ef4444' },
  btnPrimary: { backgroundColor: '#7f1d1d', padding: 14, borderRadius: 10 },
  btnText: { color: '#fff', fontWeight: '700' },
});
