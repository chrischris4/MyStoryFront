import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Toast from 'react-native-toast-message';
import {
  useAudioRecorder,
  useAudioRecorderState,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import Background from '~/components/Background';
import PlatformBlur from '~/components/PlatformBlur';
import { useTheme } from '~/context/ThemeContext';
import { useSound } from '~/context/SoundContext';
import { useUserStore, isPremiumUser } from '~/store/useUserStore';
import {
  useVoices,
  useCloneVoice,
  useDeleteVoice,
  useVoicePreview,
  useNarratorVoiceStore,
  type Voice,
} from '~/hooks/useVoices';

const MIN_RECORD_MS = 15000;
const MAX_RECORD_MS = 60000;

const CATEGORY_ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  NARRATOR: 'book-open',
  CHILD: 'smile',
  WOMAN: 'user',
  MAN: 'user',
  ELDER: 'coffee',
  CREATURE: 'star',
};

export default function VoicesScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { isNight } = useTheme();
  const { pauseBackgroundMusic } = useSound();
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
  const user = useUserStore((s) => s.user);
  const isPremium = isPremiumUser(user?.subscriptionPlan);

  const { data, isLoading } = useVoices();
  const cloneVoice = useCloneVoice();
  const deleteVoice = useDeleteVoice();
  const preview = useVoicePreview();
  const { narratorVoiceId, setNarratorVoiceId, load } = useNarratorVoiceStore();

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 250);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [voiceName, setVoiceName] = useState('');
  const [consent, setConsent] = useState(false);

  const presets = data?.presets ?? [];
  const mine = data?.mine ?? [];
  const canCloneMore = mine.length < (data?.maxCloned ?? 2);
  const textColor = isNight ? 'text-white' : 'text-slate-800';
  const subColor = isNight ? 'text-white/80' : 'text-slate-600';
  const cardStyle = { backgroundColor: isNight ? '#1e293b90' : '#38b6ff10' };

  useEffect(() => {
    load();
    pauseBackgroundMusic();
    return () => preview.stop();
  }, []);

  // Arrêt automatique à la durée maximale
  useEffect(() => {
    if (recorderState.isRecording && recorderState.durationMillis >= MAX_RECORD_MS) {
      stopRecording();
    }
  }, [recorderState.durationMillis]);

  const startRecording = async () => {
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      Toast.show({ type: 'error', text1: t('voices.micDeniedTitle'), text2: t('voices.micDenied') });
      return;
    }
    preview.stop();
    setRecordingUri(null);
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const stopRecording = async () => {
    const duration = recorderState.durationMillis;
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    if (duration < MIN_RECORD_MS) {
      Toast.show({ type: 'info', text1: t('voices.tooShortTitle'), text2: t('voices.tooShort') });
      return;
    }
    setRecordingUri(recorder.uri);
  };

  const submitClone = () => {
    if (!recordingUri || !consent || voiceName.trim().length < 2) return;
    cloneVoice.mutate(
      { uri: recordingUri, name: voiceName.trim() },
      {
        onSuccess: (voice: Voice) => {
          Toast.show({ type: 'success', text1: t('voices.createdTitle'), text2: t('voices.created') });
          setRecordingUri(null);
          setVoiceName('');
          setConsent(false);
          setNarratorVoiceId(voice.id);
        },
        onError: (err: any) => {
          Toast.show({ type: 'error', text1: t('common.error'), text2: err?.message || t('voices.createError') });
        },
      },
    );
  };

  const confirmDelete = (voice: Voice) => {
    Alert.alert(t('voices.deleteTitle'), t('voices.deleteMessage', { name: voice.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => deleteVoice.mutate(voice.id),
      },
    ]);
  };

  const renderVoice = (voice: Voice, deletable = false) => {
    const isSelected = narratorVoiceId === voice.id;
    const isPlaying = preview.playingId === voice.id;
    return (
      <TouchableOpacity
        key={voice.id}
        activeOpacity={0.8}
        onPress={() => {
          Haptics.selectionAsync();
          setNarratorVoiceId(isSelected ? null : voice.id);
        }}
        className="flex-row items-center py-3 border-b border-white/10"
      >
        <Feather
          name={isSelected ? 'check-circle' : 'circle'}
          size={22}
          color={isSelected ? '#38A169' : isNight ? '#ffffff80' : '#94a3b8'}
        />
        <Feather
          name={CATEGORY_ICONS[voice.category] ?? 'mic'}
          size={18}
          color={isNight ? '#fff' : '#334155'}
          style={{ marginLeft: 12 }}
        />
        <View className="flex-1 ml-3">
          <Text className={`${textColor} text-lg font-baloo-semibold`}>{voice.name}</Text>
          <Text className={`${subColor} text-sm font-baloo`}>{t(`voices.category.${voice.category}`)}</Text>
        </View>
        <TouchableOpacity onPress={() => preview.play(voice)} className="p-2">
          {preview.loadingId === voice.id ? (
            <ActivityIndicator color={isNight ? '#fff' : '#334155'} />
          ) : (
            <Feather name={isPlaying ? 'pause-circle' : 'play-circle'} size={26} color="#38b6ff" />
          )}
        </TouchableOpacity>
        {deletable && (
          <TouchableOpacity onPress={() => confirmDelete(voice)} className="p-2">
            <Feather name="trash-2" size={20} color="#EF4444" />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  const seconds = Math.floor(recorderState.durationMillis / 1000);
  const canSubmit = !!recordingUri && consent && voiceName.trim().length >= 2 && !cloneVoice.isPending;

  return (
    <View className="flex-1 relative" style={{ backgroundColor: isNight ? '#020205' : '#87CEEB' }}>
      <Background isNight={isNight} />

      <ScrollView
        className="flex-1 px-4 md:px-8"
        contentContainerStyle={{ paddingTop: topInset + 16, paddingBottom: bottomInset + 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center mb-2">
          <TouchableOpacity onPress={() => navigation.goBack()} className="pr-3 py-2">
            <Feather name="chevron-left" size={28} color={isNight ? '#fff' : '#334155'} />
          </TouchableOpacity>
          <Text className={`${textColor} text-4xl md:text-5xl font-baloo-semibold pt-2`}>{t('voices.title')}</Text>
        </View>
        <Text className={`${subColor} text-xl font-baloo mb-4`}>{t('voices.subtitle')}</Text>

        {/* Voix du narrateur */}
        <PlatformBlur intensity={90} tint={isNight ? 'dark' : 'light'} className="p-4 rounded-3xl overflow-hidden mb-4" style={cardStyle}>
          <Text className={`${textColor} text-2xl font-baloo-semibold`}>{t('voices.narrator')}</Text>
          <Text className={`${subColor} text-base font-baloo mb-2`}>{t('voices.narratorDesc')}</Text>
          {isLoading ? (
            <ActivityIndicator className="my-4" color={isNight ? '#fff' : '#334155'} />
          ) : (
            <>
              {mine.map((v) => renderVoice(v, true))}
              {presets.map((v) => renderVoice(v))}
              {presets.length === 0 && mine.length === 0 && (
                <Text className={`${subColor} text-base font-baloo py-2`}>{t('voices.noVoices')}</Text>
              )}
            </>
          )}
        </PlatformBlur>

        {/* Créer ma voix */}
        <PlatformBlur intensity={90} tint={isNight ? 'dark' : 'light'} className="p-4 rounded-3xl overflow-hidden mb-4" style={cardStyle}>
          <View className="flex-row justify-between items-center">
            <Text className={`${textColor} text-2xl font-baloo-semibold`}>{t('voices.myVoice')}</Text>
            <Feather name="mic" size={20} color={isNight ? '#fff' : '#000'} />
          </View>
          <Text className={`${subColor} text-base font-baloo mb-3`}>{t('voices.myVoiceDesc')}</Text>

          {!isPremium ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('BillingScreen' as never)}
              className="bg-amber-400 rounded-2xl py-3 items-center"
            >
              <Text className="text-slate-900 text-lg font-baloo-bold">{t('voices.premiumOnly')}</Text>
            </TouchableOpacity>
          ) : !canCloneMore ? (
            <Text className={`${subColor} text-base font-baloo`}>{t('voices.limitReached', { count: data?.maxCloned ?? 2 })}</Text>
          ) : (
            <>
              <View className="rounded-2xl p-3 mb-3" style={{ backgroundColor: isNight ? '#ffffff15' : '#ffffff80' }}>
                <Text className={`${subColor} text-sm font-baloo-semibold mb-1`}>{t('voices.readThis')}</Text>
                <Text className={`${textColor} text-base font-baloo`}>{t('voices.sampleText')}</Text>
              </View>

              <View className="items-center mb-3">
                <TouchableOpacity
                  onPress={recorderState.isRecording ? stopRecording : startRecording}
                  className="w-20 h-20 rounded-full items-center justify-center"
                  style={{ backgroundColor: recorderState.isRecording ? '#EF4444' : '#38b6ff' }}
                >
                  <Feather name={recorderState.isRecording ? 'square' : 'mic'} size={32} color="white" />
                </TouchableOpacity>
                <Text className={`${subColor} text-base font-baloo mt-2`}>
                  {recorderState.isRecording
                    ? t('voices.recording', { seconds, min: MIN_RECORD_MS / 1000 })
                    : recordingUri
                      ? t('voices.recorded')
                      : t('voices.tapToRecord')}
                </Text>
              </View>

              {recordingUri && (
                <>
                  <TextInput
                    value={voiceName}
                    onChangeText={setVoiceName}
                    maxLength={40}
                    placeholder={t('voices.namePlaceholder')}
                    placeholderTextColor={isNight ? '#ffffff60' : '#94a3b8'}
                    className={`${textColor} text-lg font-baloo rounded-2xl px-4 py-3 mb-3`}
                    style={{ backgroundColor: isNight ? '#ffffff15' : '#ffffff90' }}
                  />
                  <TouchableOpacity onPress={() => setConsent(!consent)} className="flex-row items-start mb-3" activeOpacity={0.8}>
                    <Feather name={consent ? 'check-square' : 'square'} size={22} color={consent ? '#38A169' : isNight ? '#fff' : '#334155'} />
                    <Text className={`${subColor} text-sm font-baloo ml-2 flex-1`}>{t('voices.consent')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={submitClone}
                    disabled={!canSubmit}
                    className="rounded-2xl py-3 items-center"
                    style={{ backgroundColor: canSubmit ? '#38A169' : '#94a3b8' }}
                  >
                    {cloneVoice.isPending ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text className="text-white text-lg font-baloo-bold">{t('voices.create')}</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </>
          )}
          <Text className={`${subColor} text-xs font-baloo mt-3`}>{t('voices.privacy')}</Text>
        </PlatformBlur>
      </ScrollView>
    </View>
  );
}
