import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, NotificationDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const setUnreadNotifications = useAuthStore((s) => s.setUnreadNotifications);
  const pushToast = useToastStore((s) => s.push);

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get<
        ApiResponse<{ notifications: NotificationDTO[]; unreadCount: number }>
      >('/notifications');
      setUnreadNotifications(res.data.data.unreadCount);
      return res.data.data;
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (err) => pushToast('error', 'Failed to update notification', getApiErrorMessage(err)),
  });

  const markAllMutation = useMutation({
    mutationFn: async () => {
      await api.patch('/notifications/read-all');
    },
    onSuccess: () => {
      setUnreadNotifications(0);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      pushToast('info', 'All notifications marked as read');
    },
    onError: (err) => pushToast('error', 'Failed to update notifications', getApiErrorMessage(err)),
  });

  const items = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <AppLayout
      title="Notifications"
      subtitle="Booking requests, confirmations, cancellations, and journey reminders."
      primaryAction={{ label: 'Find Rides', to: '/find-rides' }}
    >
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
          {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
        </p>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E3548] text-xs font-semibold text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636] cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5 text-[#18A999]" aria-hidden="true" />
            Mark all as read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-12 text-center">
          <Bell className="h-8 w-8 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-semibold text-[#102B3F] dark:text-white">
            You are all caught up
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Notifications about seat requests, approvals, and ride updates will show up here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] divide-y divide-slate-100 dark:divide-[#1E3548]">
          {items.map((item) => (
            <div
              key={item.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                item.isRead ? 'opacity-75' : 'bg-[#18A999]/[0.04] dark:bg-[#18A999]/[0.06]'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-[#102B3F] dark:text-white text-sm">
                    {item.title}
                  </span>
                  {!item.isRead && (
                    <span className="text-xs font-semibold text-[#18A999]">· Unread</span>
                  )}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.message}
                </p>
                <p className="text-xs font-mono text-slate-400">
                  {new Date(item.createdAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {item.relatedRideId && (
                  <Link
                    to={`/rides/${item.relatedRideId}`}
                    className="text-xs font-semibold text-[#18A999] hover:text-[#12897C] whitespace-nowrap"
                  >
                    View ride
                  </Link>
                )}
                {!item.isRead && (
                  <button
                    type="button"
                    onClick={() => markReadMutation.mutate(item.id)}
                    className="text-xs font-medium text-slate-500 hover:text-[#102B3F] dark:hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
