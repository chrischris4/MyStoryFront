import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { api } from '~/services/api';
import { useUserStore } from '~/store/useUserStore';

export type VoiceCategory = 'NARRATOR' | 'CHILD' | 'WOMAN' | 'MAN' | 'ELDER' | 'CREATURE';

export type Voice = {
  id: number;
  name: string;
  kind: 'PRESET' | 'CLONED';
  category: VoiceCategory;
  language: string;
  previewUrl?: string | null;
};

export const useVoices = () => {
  const accessToken = useUserStore((state) => state.accessToken);
  return useQuery({
    queryKey: ['voices'],
    queryFn: async () => {
      const data = await api.getVoices();
      return data as { presets: Voice[]; mine: Voice[]; maxCloned: number };
    },
    enabled: !!accessToken,
    staleTime: 1000 * 60 * 10,
  });
};

export const useCloneVoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ uri, name }: { uri: string; name: string }) => api.cloneVoice(uri, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['voices'] }),
  });
};

export const useDeleteVoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteVoice(id),
    onSuccess: (_data, id) => {
      if (useNarratorVoiceStore.getState().narratorVoiceId === id) {
        useNarratorVoiceStore.getState().setNarratorVoiceId(null);
      }
      queryClient.invalidateQueries({ queryKey: ['voices'] });
      queryClient.invalidateQueries({ queryKey: ['characters'] });
      queryClient.removeQueries({ queryKey: ['pageAudio'] });
    },
  });
};

// Voix du narrateur choisie par l'utilisateur (null = voix par défaut)
const NARRATOR_KEY = '@narrator_voice_id';

type NarratorVoiceStore = {
  narratorVoiceId: number | null;
  setNarratorVoiceId: (id: number | null) => void;
  load: () => Promise<void>;
};

export const useNarratorVoiceStore = create<NarratorVoiceStore>((set) => ({
  narratorVoiceId: null,
  setNarratorVoiceId: (id) => {
    set({ narratorVoiceId: id });
    if (id) AsyncStorage.setItem(NARRATOR_KEY, String(id)).catch(() => {});
    else AsyncStorage.removeItem(NARRATOR_KEY).catch(() => {});
  },
  load: async () => {
    const stored = await AsyncStorage.getItem(NARRATOR_KEY).catch(() => null);
    if (stored) set({ narratorVoiceId: Number(stored) });
  },
}));

// Écoute d'un extrait de voix
export const useVoicePreview = () => {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);

  useEffect(() => {
    if (status.didJustFinish) setPlayingId(null);
  }, [status.didJustFinish]);

  const play = async (voice: Voice) => {
    if (playingId === voice.id) {
      player.pause();
      setPlayingId(null);
      return;
    }
    try {
      setLoadingId(voice.id);
      const url = voice.previewUrl || (await api.previewVoice(voice.id)).url;
      player.replace({ uri: url });
      player.play();
      setPlayingId(voice.id);
    } finally {
      setLoadingId(null);
    }
  };

  const stop = () => {
    player.pause();
    setPlayingId(null);
  };

  return { play, stop, loadingId, playingId };
};

// Lecture audio d'une histoire, page par page
export const useStoryNarration = ({
  pageId,
  enabled,
  nextPageId,
  onPageFinished,
  onError,
}: {
  pageId: number | null;
  enabled: boolean;
  nextPageId?: number | null;
  onPageFinished: () => void;
  onError: () => void;
}) => {
  const queryClient = useQueryClient();
  const narratorVoiceId = useNarratorVoiceStore((s) => s.narratorVoiceId);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const [isLoading, setIsLoading] = useState(false);
  const finishedRef = useRef(onPageFinished);
  finishedRef.current = onPageFinished;

  const fetchAudio = (id: number) =>
    queryClient.fetchQuery({
      queryKey: ['pageAudio', id, narratorVoiceId],
      queryFn: async () => (await api.getPageAudio(id, narratorVoiceId)).url,
      staleTime: Infinity,
    });

  useEffect(() => {
    useNarratorVoiceStore.getState().load();
  }, []);

  useEffect(() => {
    if (!enabled || !pageId) {
      player.pause();
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    player.pause();

    fetchAudio(pageId)
      .then((url) => {
        if (cancelled) return;
        player.replace({ uri: url });
        player.play();
        // Préparer la page suivante pendant la lecture
        if (nextPageId) fetchAudio(nextPageId).catch(() => {});
      })
      .catch(() => {
        if (!cancelled) onError();
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pageId, enabled, narratorVoiceId]);

  useEffect(() => {
    if (enabled && status.didJustFinish) finishedRef.current();
  }, [status.didJustFinish, enabled]);

  return { isLoading, isPlaying: status.playing };
};
