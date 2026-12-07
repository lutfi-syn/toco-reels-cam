import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Linking } from 'react-native';
import {
  Camera,
  useCameraPermission,
  useMicrophonePermission,
} from 'react-native-vision-camera';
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

export default function CameraGuide({ scenario, portfolioName, onExit }) {
  const { hasPermission: hasCamPerm, requestPermission: requestCamPerm } = useCameraPermission();
  const { hasPermission: hasMicPerm, requestPermission: requestMicPerm } = useMicrophonePermission();
  const [mediaPerm, requestMediaPerm] = MediaLibrary.usePermissions();

  const [devices, setDevices] = useState([]);
  const [devicesLoaded, setDevicesLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!hasCamPerm) {
          await requestCamPerm();
        }
        if (!hasMicPerm) {
          await requestMicPerm();
        }
        if (!mediaPerm?.granted) {
          await requestMediaPerm();
        }
        const list = await Camera.getAvailableCameraDevices();
        if (active && Array.isArray(list)) {
          setDevices(list);
        }
      } catch (_) {
        // Cihaz sorgusu hatası durumunda boş liste kalır
      } finally {
        if (active) {
          setDevicesLoaded(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [hasCamPerm]);

  const backDevices = useMemo(() => {
    return devices.filter((d) => d && d.position === 'back');
  }, [devices]);

  const ultraWideDevice = useMemo(() => {
    return (
      backDevices.find(
        (d) =>
          Array.isArray(d.physicalDevices) &&
          d.physicalDevices.includes('ultra-wide-angle-camera')
      ) || null
    );
  }, [backDevices]);

  const mainWideDevice = useMemo(() => {
    return (
      backDevices.find(
        (d) =>
          d.id !== ultraWideDevice?.id &&
          Array.isArray(d.physicalDevices) &&
          d.physicalDevices.includes('wide-angle-camera')
      ) ||
      backDevices.find((d) => d.id !== ultraWideDevice?.id) ||
      backDevices[0] ||
      null
    );
  }, [backDevices, ultraWideDevice]);

  const presets = useMemo(() => {
    const list = [];
    if (ultraWideDevice) {
      list.push({
        label: '0.6x GENİŞ',
        device: ultraWideDevice,
        zoom: ultraWideDevice.neutralZoom ?? ultraWideDevice.minZoom ?? 1,
      });
    }
    if (mainWideDevice && mainWideDevice.id !== ultraWideDevice?.id) {
      list.push({
        label: '1.0x ANA',
        device: mainWideDevice,
        zoom: mainWideDevice.neutralZoom ?? 1,
      });
      if (mainWideDevice.maxZoom >= 2) {
        list.push({
          label: '2.0x ZOOM',
          device: mainWideDevice,
          zoom: Math.min(2, mainWideDevice.maxZoom),
        });
      }
    }
    if (list.length === 0 && backDevices[0]) {
      const fallback = backDevices[0];
      list.push({
        label: '0.6x GENİŞ',
        device: fallback,
        zoom: fallback.minZoom ?? 1,
      });
      if (fallback.neutralZoom && fallback.neutralZoom > (fallback.minZoom ?? 1)) {
        list.push({
          label: '1.0x ANA',
          device: fallback,
          zoom: fallback.neutralZoom,
        });
      }
    }
    return list;
  }, [ultraWideDevice, mainWideDevice, backDevices]);

  const [presetIndex, setPresetIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [timer, setTimer] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, z: 0 });

  const cameraRef = useRef(null);
  const timerRef = useRef(null);
  const currentStep = scenario.steps[stepIndex];
  const activePreset = presets[presetIndex] || presets[0] || null;
  const activeDevice = activePreset?.device || null;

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
    const normalizedUri = uri.startsWith('file://') ? uri : `file://${uri}`;
    const asset = await MediaLibrary.createAssetAsync(normalizedUri);
    const albumName = `TOCO_${portfolioName || 'Reels'}`;
    const album = await MediaLibrary.getAlbumAsync(albumName);
    if (!album) {
      await MediaLibrary.createAlbumAsync(albumName, asset, false);
    } else {
      await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
    }
  };

  const handleCycleLens = () => {
    if (isRecording || presets.length <= 1) return;
    setPresetIndex((prev) => (prev + 1) % presets.length);
  };

  const handleVideoToggle = async () => {
    if (!cameraRef.current || !activeDevice) return;

    if (isRecording) {
      try {
        await cameraRef.current.stopRecording();
      } catch (_) {
        setIsRecording(false);
      }
      return;
    }

    try {
      if (!hasMicPerm) {
        await requestMicPerm();
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsRecording(true);

      cameraRef.current.startRecording({
        fileType: 'mp4',
        onRecordingFinished: async (video) => {
          setIsRecording(false);
          try {
            if (video?.path) {
              await saveToAlbum(video.path);
              if (stepIndex < scenario.steps.length - 1) {
                setStepIndex((prev) => prev + 1);
              } else {
                Alert.alert('Çekim Tamamlandı', 'Tüm Reels klipleri galeriye kaydedildi.');
                onExit();
              }
            }
          } catch (saveErr) {
            Alert.alert('Kayıt Aktarım Hatası', saveErr?.message || 'Video albüme kaydedilemedi.');
          }
        },
        onRecordingError: (err) => {
          setIsRecording(false);
          Alert.alert('Kayıt Hatası', err?.message || 'Video kaydı sırasında hata oluştu.');
        },
      });
    } catch (e) {
      setIsRecording(false);
      Alert.alert('Kayıt Hatası', e?.message || 'Video kaydı başlatılamadı.');
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current || !activeDevice || isRecording) return;
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const photo = await cameraRef.current.takePhoto({
        flash: 'off',
      });
      if (photo?.path) {
        await saveToAlbum(photo.path);
        Alert.alert('Kare Kaydedildi', `${currentStep.title} fotoğrafı albüme eklendi.`);
      }
    } catch (e) {
      Alert.alert('Fotoğraf Hatası', e?.message || 'Fotoğraf çekilemedi.');
    }
  };

  if (!devicesLoaded) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Kamera donanımı hazırlanıyor...</Text>
      </View>
    );
  }

  if (!hasCamPerm) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Kamera izni gerekli</Text>
        <TouchableOpacity style={styles.btnPrimary} onPress={requestCamPerm}>
          <Text style={styles.btnText}>İzin Ver</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btnSecondary, { marginTop: 10 }]} onPress={() => Linking.openSettings()}>
          <Text style={styles.btnText}>Uygulama Ayarlarını Aç</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!activeDevice) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>
          Arka kamera bulunamadı (Toplam cihaz: {devices.length}, Arka: {backDevices.length})
        </Text>
        <TouchableOpacity style={styles.btnSecondary} onPress={() => Linking.openSettings()}>
          <Text style={styles.btnText}>İzinleri Kontrol Et</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btnPrimary, { marginTop: 10 }]} onPress={onExit}>
          <Text style={styles.btnText}>Geri Dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const targetZoom = Math.min(
    Math.max(activePreset?.zoom ?? 1, activeDevice.minZoom ?? 1),
    activeDevice.maxZoom ?? 1
  );

  return (
    <View style={styles.container}>
      <Camera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        device={activeDevice}
        isActive={true}
        zoom={targetZoom}
        video={true}
        photo={true}
        audio={Boolean(hasMicPerm)}
      />

      <View style={styles.overlay}>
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
          <TouchableOpacity style={styles.zoomBtn} onPress={handleCycleLens}>
            <Text style={styles.zoomText}>{activePreset?.label || '0.6x GENİŞ'}</Text>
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, justifyContent: 'space-between' },
  center: { flex: 1, backgroundColor: '#0a0a0a', justifyContent: 'center', alignItems: 'center', padding: 20 },
  text: { color: '#fff', marginBottom: 16, fontSize: 16, textAlign: 'center' },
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
  btnPrimary: { backgroundColor: '#7f1d1d', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10 },
  btnSecondary: { backgroundColor: '#262626', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10, borderWidth: 1, borderColor: '#525252' },
  btnText: { color: '#fff', fontWeight: '700' },
});
