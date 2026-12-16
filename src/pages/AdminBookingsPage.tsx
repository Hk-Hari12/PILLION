import { Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { ApiResponse, BookingDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { AppLayout } from '../components/layout/AppLayout';
import { StatusText } from '../components/ui/StatusText';

export function AdminBookingsPage() {
  const user = useAuthStore((s) => s.user);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['admin-bookings'],
    enabled: user?.role === 'ADMIN',
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ bookings: BookingDTO[] }>>('/admin/bookings');
      return res.data.data.bookings;
    },
  });

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  return (
    <AppLayout
      title="Booking Management"
      subtitle="Platform-wide view of passenger seat requests and confirmations."
      primaryAction={{ label: 'Admin Overview', to: '/admin' }}
    >
      <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F5F7FA] dark:bg-[#0D1C28] text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Passenger</th>
                <th className="px-6 py-3.5 font-semibold">Route</th>
                <th className="px-6 py-3.5 font-semibold">Driver</th>
                <th className="px-6 py-3.5 font-semibold text-right">Seats</th>
                <th className="px-6 py-3.5 font-semibold text-right">Total</th>
                <th className="px-6 py-3.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E3548]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Loading bookings...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No bookings recorded yet.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-[#102B3F] dark:text-white">
                        {b.passenger?.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {b.passenger?.email}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-[#102B3F] dark:text-white whitespace-nowrap">
                      {b.ride ? `${b.ride.origin} → ${b.ride.destination}` : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {b.ride?.driver.fullName || '—'}
                    </td>
                    <td className="px-6 py-3.5 font-mono tabular-nums text-right">
                      {b.seatsRequested}
                    </td>
                    <td className="px-6 py-3.5 font-mono tabular-nums font-semibold text-right">
                      ${b.totalPrice}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusText status={b.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
