import { useEffect } from 'react';
import { Platform, AppState } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import Toast from 'react-native-toast-message';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useUserStore } from '~/store/useUserStore';
import { api } from '~/services/api';
import { navigationRef, navigateWhenReady } from '~/navigation/navigationRef';
import { useUnreadNotificationsCount } from '~/hooks/useNotificationCenter';

// En premier plan, on affiche un toast in-app plutôt que la bannière système
Notifications.setNotificationHandler({
  handleNotification: async () => {
    const isAppInForeground = AppState.currentState === 'active';
    return {
      shouldShowBanner: !isAppInForeground,
      shouldShowList: !isAppInForeground,
      shouldPlaySound: !isAppInForeground,
      shouldSetBadge: true,
    };
  },
});

export type NotificationData = {
  type?: string;
  storyId?: number | string;
  groupId?: number | string;
  [key: string]: any;
};

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) return null;

  try {
    // Android 13+ : le canal doit exister avant la demande de permission
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#38b6ff',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch (err) {
    console.error('Error getting push token:', err);
    return null;
  }
}

// Navigation à partir du contenu d'une notification
export function openNotificationTarget(data: NotificationData) {
  const storyId = data?.storyId ? Number(data.storyId) : null;

  navigateWhenReady(() => {
    if (storyId && data.type !== 'STORY_FAILED') {
      navigationRef.navigate('StoryDetail', { storyId });
    } else if (data?.groupId) {
      navigationRef.navigate('GroupScreen');
    } else {
      navigationRef.navigate('Notifications');
    }
  });
}

async function refreshUserProfile() {
  try {
    const profile = await api.getProfile();
    if (profile) useUserStore.getState().setUser(profile);
  } catch {
    // silencieux
  }
}

// Rafraîchit les données concernées par la notification
function refreshDataFor(data: NotificationData, queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ['notifications'] });

  switch (data?.type) {
    case 'STORY_READY':
    case 'STORY_FAILED':
      queryClient.invalidateQueries({ queryKey: ['stories'] });
      if (data.type === 'STORY_FAILED') refreshUserProfile();
      break;
    case 'INVITATION_RECEIVED':
      queryClient.invalidateQueries({ queryKey: ['groupInvitations'] });
      break;
    case 'INVITATION_ACCEPTED':
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: ['groupMembers'] });
      break;
    case 'NEW_GROUP_STORY':
      queryClient.invalidateQueries({ queryKey: ['groupStories'] });
      break;
    case 'COINS_CREDITED':
      refreshUserProfile();
      break;
  }
}

const TOAST_TYPE: Record<string, 'success' | 'error' | 'info'> = {
  STORY_READY: 'success',
  COINS_CREDITED: 'success',
  INVITATION_ACCEPTED: 'success',
  STORY_FAILED: 'error',
};

export function useNotifications() {
  const accessToken = useUserStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const { i18n } = useTranslation();
  const { data: unreadCount } = useUnreadNotificationsCount();
  const lastResponse = Notifications.useLastNotificationResponse();

  // Enregistrement du token (seulement une fois connecté)
  useEffect(() => {
    if (!accessToken) return;

    registerForPushNotificationsAsync().then((token) => {
      if (token) {
        api.registerPushToken(token, i18n.language).catch((err) =>
          console.error('Error registering push token:', err)
        );
      }
    });
  }, [accessToken, i18n.language]);

  // Notification reçue app ouverte → toast + refresh
  useEffect(() => {
    if (!accessToken) return;

    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body } = notification.request.content;
      const data = notification.request.content.data as NotificationData;

      refreshDataFor(data, queryClient);

      Toast.show({
        type: TOAST_TYPE[data?.type ?? ''] ?? 'info',
        text1: title ?? undefined,
        text2: body ?? undefined,
        visibilityTime: 4000,
        onPress: () => {
          Toast.hide();
          openNotificationTarget(data);
        },
      });
    });

    return () => sub.remove();
  }, [accessToken, queryClient]);

  // Tap sur une notification (app en arrière-plan ou fermée)
  useEffect(() => {
    if (!accessToken || !lastResponse) return;
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const data = lastResponse.notification.request.content.data as NotificationData;
    refreshDataFor(data, queryClient);
    openNotificationTarget(data);
    Notifications.clearLastNotificationResponseAsync?.();
  }, [lastResponse, accessToken, queryClient]);

  // Badge de l'icône de l'app = notifications non lues
  useEffect(() => {
    if (typeof unreadCount === 'number') {
      Notifications.setBadgeCountAsync(unreadCount).catch(() => {});
    }
  }, [unreadCount]);

  // Au retour au premier plan, on rafraîchit le compteur
  useEffect(() => {
    if (!accessToken) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      }
    });
    return () => sub.remove();
  }, [accessToken, queryClient]);
}
