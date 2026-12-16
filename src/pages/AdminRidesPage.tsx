import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, RideDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusText } from '../components/ui/StatusText';

export function AdminRidesPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [confirmRide, setConfirmRide] = useState<RideDTO | null>(null);

  const { data: rides = [], isLoading } = useQuery({
    queryKey: ['admin-rides'],
    enabled: user?.role === 'ADMIN',
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ rides: RideDTO[] }>>('/admin/rides');
      return res.data.data.rides;
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/rides/${id}`);
    },
    onSuccess: () => {
      pushToast('info', 'Ride cancelled by moderation', 'Driver and booked passengers have been notified.');
      setConfirmRide(null);
      queryClient.invalidateQueries({ queryKey: ['admin-rides'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['rides-search'] });
    },
    onError: (err) => {
      setConfirmRide(null);
      pushToast('error', 'Failed to moderate ride', getApiErrorMessage(err));
    },
  });

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  return (
    <AppLayout
      title="Ride Management"
      subtitle="Audit all published rides and remove inappropriate listings."
      primaryAction={{ label: 'Admin Overview', to: '/admin' }}
    >
      <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] dark:bg-[#0D1C28] text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Route</th>
                <th className="px-6 py-3.5 font-semibold">Driver & Vehicle</th>
                <th className="px-6 py-3.5 font-semibold">Schedule</th>
                <th className="px-6 py-3.5 font-semibold text-right">Seats</th>
                <th className="px-6 py-3.5 font-semibold text-right">Fare</th>
                <th className="px-6 py-3.5 font-semibold">Status</th>
                <th className="px-6 py-3.5 font-semibold text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E3548]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                    Loading rides...
                  </td>
                </tr>
              ) : (
                rides.map((r) => (
                  <tr key={r.id}>
                    <td className="px-6 py-3.5 font-semibold text-[#102B3F] dark:text-white whitespace-nowrap">
                      {r.origin} → {r.destination}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="text-[#102B3F] dark:text-white font-medium">{r.driver.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {r.vehicle.brand} {r.vehicle.model}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {r.departureDate} {r.departureTime}
                    </td>
                    <td className="px-6 py-3.5 font-mono tabular-nums text-right">
                      {r.availableSeats}/{r.totalOfferedSeats}
                    </td>
                    <td className="px-6 py-3.5 font-mono tabular-nums font-semibold text-right">
                      ${r.pricePerSeat}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusText status={r.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {(r.status === 'ACTIVE' || r.status === 'FULL') && (
                        <button
                          type="button"
                          onClick={() => setConfirmRide(r)}
                          disabled={removeMutation.isPending}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel Ride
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
        open={Boolean(confirmRide)}
        title="Cancel this ride via moderation?"
        description={
          confirmRide
            ? `${confirmRide.origin} → ${confirmRide.destination} (${confirmRide.departureDate}) will be cancelled, open bookings will be cancelled while preserving history, and all affected users will be notified.`
            : ''
        }
        confirmLabel="Cancel Ride"
        pending={removeMutation.isPending}
        onCancel={() => setConfirmRide(null)}
        onConfirm={() => {
          if (confirmRide) removeMutation.mutate(confirmRide.id);
        }}
      />
    </AppLayout>
  );
}
