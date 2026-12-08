import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '~/services/api';
import { useUserStore } from '~/store/useUserStore';

export type AppNotification = {
  id: number;
  title: string;
  body: string;
  data?: { type?: string; storyId?: number; groupId?: number } | null;
  read: boolean;
  createdAt: string;
};

export const useNotificationList = () => {
  const accessToken = useUserStore((state) => state.accessToken);
  return useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: () => api.getNotifications(),
    enabled: !!accessToken,
    staleTime: 1000 * 30,
  });
};

export const useUnreadNotificationsCount = () => {
  const accessToken = useUserStore((state) => state.accessToken);
  return useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: async () => (await api.getUnreadNotificationsCount()).count,
    enabled: !!accessToken,
    staleTime: 1000 * 30,
  });
};

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
};

export const useClearNotifications = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.clearNotifications(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
};

export const useNotificationSettings = () => {
  const accessToken = useUserStore((state) => state.accessToken);
  return useQuery({
    queryKey: ['notifications', 'settings'],
    queryFn: async () => (await api.getNotificationSettings()).enabled,
    enabled: !!accessToken,
  });
};

export const useUpdateNotificationSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => api.updateNotificationSettings(enabled),
    onMutate: async (enabled) => {
      const previous = queryClient.getQueryData<boolean>(['notifications', 'settings']);
      queryClient.setQueryData(['notifications', 'settings'], enabled);
      return { previous };
    },
    onError: (_err, _enabled, context) => {
      queryClient.setQueryData(['notifications', 'settings'], context?.previous);
    },
  });
};
