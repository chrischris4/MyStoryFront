import React from 'react';
import { View, Text, TouchableOpacity, FlatList, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import LottieView from 'lottie-react-native';
import * as Haptics from 'expo-haptics';
import Background from '~/components/Background';
import PlatformBlur from '~/components/PlatformBlur';
import { useTheme } from '~/context/ThemeContext';
import {
  useNotificationList,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useClearNotifications,
  type AppNotification,
} from '~/hooks/useNotificationCenter';
import { openNotificationTarget } from '~/hooks/useNotifications';

const ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  STORY_READY: 'book-open',
  STORY_FAILED: 'alert-circle',
  STORY_FAVORITED: 'heart',
  NEW_GROUP_STORY: 'book',
  INVITATION_RECEIVED: 'mail',
  INVITATION_ACCEPTED: 'user-check',
  INVITATION_DECLINED: 'user-x',
  COINS_CREDITED: 'gift',
};

const ICON_COLORS: Record<string, string> = {
  STORY_READY: '#10B981',
  STORY_FAILED: '#EF4444',
  STORY_FAVORITED: '#EC4899',
  COINS_CREDITED: '#F59E0B',
};

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { isNight } = useTheme();
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
  const { data: notifications = [], isLoading, refetch, isRefetching } = useNotificationList();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const clearAll = useClearNotifications();

  const hasUnread = notifications.some((n) => !n.read);
  const groundColor = isNight ? '#2E313F' : '#38A169';
  const groundBorderColor = isNight ? '#44495D' : '#2F855A';

  const formatRelative = (date: string) => {
    const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
    if (minutes < 1) return t('notifications.justNow');
    if (minutes < 60) return t('notifications.minutesAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('notifications.hoursAgo', { count: hours });
    return t('notifications.daysAgo', { count: Math.floor(hours / 24) });
  };

  const handlePress = (item: AppNotification) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!item.read) markRead.mutate(item.id);
    if (item.data?.storyId || item.data?.groupId) {
      openNotificationTarget(item.data);
    }
  };

  const renderItem = ({ item }: { item: AppNotification }) => {
    const type = item.data?.type ?? '';
    const iconColor = ICON_COLORS[type] ?? '#38b6ff';

    return (
      <TouchableOpacity activeOpacity={0.8} onPress={() => handlePress(item)}>
        <PlatformBlur
          intensity={90}
          tint={isNight ? 'dark' : 'light'}
          className="p-4 rounded-2xl mb-3 overflow-hidden"
          style={{ backgroundColor: isNight ? '#1e293b90' : item.read ? '#38b6ff10' : '#ffffff90' }}
        >
          <View className="flex-row items-start gap-3">
            <View
              className="w-11 h-11 rounded-full items-center justify-center"
              style={{ backgroundColor: `${iconColor}25` }}
            >
              <Feather name={ICONS[type] ?? 'bell'} size={20} color={iconColor} />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center justify-between">
                <Text
                  className={`${isNight ? 'text-white' : 'text-slate-800'} text-lg font-baloo-semibold flex-1`}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                {!item.read && <View className="w-2.5 h-2.5 rounded-full bg-red-500 ml-2" />}
              </View>
              <Text className={`${isNight ? 'text-white/80' : 'text-slate-600'} text-base font-baloo`}>
                {item.body}
              </Text>
              <Text className={`${isNight ? 'text-white/50' : 'text-slate-400'} text-sm font-baloo mt-1`}>
                {formatRelative(item.createdAt)}
              </Text>
            </View>
          </View>
        </PlatformBlur>
      </TouchableOpacity>
    );
  };

  return (
    <View className="flex-1 relative" style={{ backgroundColor: isNight ? '#020205' : '#87CEEB' }}>
      <Background isNight={isNight} />

      <View
        className="absolute bottom-0 left-0 right-0 border-t-4 h-[75px] flex flex-row items-center justify-between p-4 z-30"
        style={{ backgroundColor: groundColor, borderColor: groundBorderColor, bottom: bottomInset }}
      >
        <View style={{ position: 'absolute', top: '100%', left: 0, right: 0, height: 200, backgroundColor: groundColor }} />
        <TouchableOpacity activeOpacity={0.8} onPress={() => navigation.goBack()} className="px-4">
          <Feather name="chevron-left" size={24} color="white" />
        </TouchableOpacity>
        {notifications.length > 0 && (
          <View className="flex-row gap-4 px-2">
            {hasUnread && (
              <TouchableOpacity activeOpacity={0.8} onPress={() => markAllRead.mutate()} className="flex-row items-center gap-1">
                <Feather name="check-circle" size={18} color="white" />
                <Text className="text-white font-baloo-semibold text-base">{t('notifications.markAllRead')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity activeOpacity={0.8} onPress={() => clearAll.mutate()} className="flex-row items-center gap-1">
              <Feather name="trash-2" size={18} color="white" />
              <Text className="text-white font-baloo-semibold text-base">{t('notifications.clearAll')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View className="flex-1 w-full px-4 md:px-8" style={{ paddingTop: topInset + 16, paddingBottom: 75 + bottomInset }}>
        <Text className={`${isNight ? 'text-white' : 'text-slate-800'} text-4xl md:text-5xl font-baloo-semibold pt-4`}>
          {t('notifications.title')}
        </Text>
        <Text className={`${isNight ? 'text-white/80' : 'text-slate-600'} text-xl md:text-2xl font-baloo mb-4`}>
          {t('notifications.subtitle')}
        </Text>

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <LottieView
              source={require('../../assets/animations/LoadingWhite.json')}
              autoPlay
              loop
              style={{ width: 100, height: 100 }}
            />
          </View>
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#fff" />}
            ListEmptyComponent={
              <View className="items-center mt-12">
                <Feather name="bell-off" size={48} color={isNight ? '#ffffff80' : '#33415580'} />
                <Text className={`${isNight ? 'text-white/80' : 'text-slate-600'} text-xl font-baloo mt-4 text-center`}>
                  {t('notifications.empty')}
                </Text>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
}
