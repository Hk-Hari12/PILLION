import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, UserDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusText } from '../components/ui/StatusText';

export function AdminUsersPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [search, setSearch] = useState('');
  const [confirmUser, setConfirmUser] = useState<UserDTO | null>(null);

  const { data: usersList = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    enabled: user?.role === 'ADMIN',
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ users: UserDTO[] }>>('/admin/users');
      return res.data.data.users;
    },
  });

  const suspendMutation = useMutation({
    mutationFn: async ({ id, isSuspended }: { id: string; isSuspended: boolean }) => {
      await api.patch(`/admin/users/${id}/suspend`, { isSuspended });
    },
    onSuccess: () => {
      pushToast('info', 'User status updated');
      setConfirmUser(null);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => {
      setConfirmUser(null);
      pushToast('error', 'Action failed', getApiErrorMessage(err));
    },
  });

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  const filtered = usersList.filter(
    (u) =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AppLayout
      title="User Management"
      subtitle="View all registered passengers, drivers, and administrators."
      primaryAction={{ label: 'Admin Overview', to: '/admin' }}
    >
      <div className="mb-5 max-w-sm relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          type="text"
          aria-label="Filter users by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name or email..."
          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
        />
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] dark:bg-[#0D1C28] text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3.5 font-semibold">User</th>
                <th className="px-6 py-3.5 font-semibold">Role</th>
                <th className="px-6 py-3.5 font-semibold text-right">Rating</th>
                <th className="px-6 py-3.5 font-semibold text-right">Trips</th>
                <th className="px-6 py-3.5 font-semibold">Status</th>
                <th className="px-6 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E3548]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Loading users...
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-[#102B3F] dark:text-white">{u.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                      {u.role}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                      {u.totalRatings > 0 ? u.averageRating.toFixed(1) : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                      {u.totalCompletedRides}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusText status={u.isSuspended ? 'SUSPENDED' : 'VERIFIED'} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {u.id !== user.id && (
                        <button
                          type="button"
                          onClick={() => setConfirmUser(u)}
                          disabled={suspendMutation.isPending}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            u.isSuspended
                              ? 'border-[#18A999] text-[#12897C] dark:text-[#4AD7C8] hover:bg-[#18A999]/10'
                              : 'border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                          }`}
                        >
                          {u.isSuspended ? 'Reinstate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmUser)}
        title={confirmUser?.isSuspended ? 'Reinstate this user?' : 'Suspend this user?'}
        description={
          confirmUser
            ? confirmUser.isSuspended
              ? `${confirmUser.fullName} (${confirmUser.email}) will regain access to sign in and use PILLION.`
              : `${confirmUser.fullName} (${confirmUser.email}) will be blocked from signing in and hidden from ride search.`
            : ''
        }
        confirmLabel={confirmUser?.isSuspended ? 'Reinstate User' : 'Suspend User'}
        tone={confirmUser?.isSuspended ? 'primary' : 'danger'}
        pending={suspendMutation.isPending}
        onCancel={() => setConfirmUser(null)}
        onConfirm={() => {
          if (confirmUser) {
            suspendMutation.mutate({ id: confirmUser.id, isSuspended: !confirmUser.isSuspended });
          }
        }}
      />
    </AppLayout>
  );
}
