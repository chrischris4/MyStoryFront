import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useVoices, useVoicePreview, type Voice } from '~/hooks/useVoices';

type VoicePickerProps = {
  value: number | null;
  onChange: (voiceId: number | null) => void;
  isNight: boolean;
};

export default function VoicePicker({ value, onChange, isNight }: VoicePickerProps) {
  const { t } = useTranslation();
  const { data } = useVoices();
  const preview = useVoicePreview();
  const voices: Voice[] = [...(data?.mine ?? []), ...(data?.presets ?? [])];

  useEffect(() => () => preview.stop(), []);

  const chip = (selected: boolean) => ({
    backgroundColor: selected ? '#38b6ff' : isNight ? '#334155' : '#f3f4f6',
  });

  return (
    <View className="mb-4">
      <Text className={`${isNight ? 'text-white' : 'text-gray-600'} text-sm font-baloo-semibold mb-1`}>
        {t('voices.characterVoice')}
      </Text>
      <Text className={`${isNight ? 'text-white/60' : 'text-gray-400'} text-xs font-baloo mb-2`}>
        {t('voices.characterVoiceDesc')}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => onChange(null)} className="rounded-xl px-4 py-2 mr-2 justify-center" style={chip(value === null)}>
          <Text className={`${value === null || isNight ? 'text-white' : 'text-gray-700'} font-baloo-semibold`}>
            {t('voices.auto')}
          </Text>
        </TouchableOpacity>
        {voices.map((voice) => {
          const selected = value === voice.id;
          return (
            <TouchableOpacity
              key={voice.id}
              onPress={() => onChange(voice.id)}
              className="flex-row items-center rounded-xl pl-4 pr-2 py-2 mr-2"
              style={chip(selected)}
            >
              <Text className={`${selected || isNight ? 'text-white' : 'text-gray-700'} font-baloo-semibold mr-1`}>
                {voice.kind === 'CLONED' ? '🎙️ ' : ''}{voice.name}
              </Text>
              <TouchableOpacity onPress={() => preview.play(voice)} className="p-1">
                {preview.loadingId === voice.id ? (
                  <ActivityIndicator size="small" color={selected || isNight ? '#fff' : '#38b6ff'} />
                ) : (
                  <Feather
                    name={preview.playingId === voice.id ? 'pause-circle' : 'play-circle'}
                    size={20}
                    color={selected || isNight ? '#fff' : '#38b6ff'}
                  />
                )}
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}
