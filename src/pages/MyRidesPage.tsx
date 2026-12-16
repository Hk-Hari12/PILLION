import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Edit3, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, RideDTO, RideStatus } from '../shared/types';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusText } from '../components/ui/StatusText';
import { formatShortDate } from '../components/ui/RideCard';

export function MyRidesPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [statusFilter, setStatusFilter] = useState<'ALL' | RideStatus>('ALL');
  const [pendingAction, setPendingAction] = useState<{ type: 'cancel' | 'complete'; ride: RideDTO } | null>(null);

  const { data: rides = [], isLoading } = useQuery({
    queryKey: ['my-rides'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ rides: RideDTO[] }>>('/rides/my-rides');
      return res.data.data.rides;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (rideId: string) => {
      await api.patch(`/rides/${rideId}/cancel`);
    },
    onSuccess: () => {
      pushToast('info', 'Ride cancelled', 'Affected passengers have been notified.');
      setPendingAction(null);
      queryClient.invalidateQueries({ queryKey: ['my-rides'] });
      queryClient.invalidateQueries({ queryKey: ['rides-search'] });
    },
    onError: (err) => {
      setPendingAction(null);
      pushToast('error', 'Failed to cancel ride', getApiErrorMessage(err));
    },
  });

  const completeMutation = useMutation({
    mutationFn: async (rideId: string) => {
      await api.patch(`/rides/${rideId}/complete`);
    },
    onSuccess: () => {
      pushToast('success', 'Ride completed', 'Confirmed passengers can now submit a review.');
      setPendingAction(null);
      queryClient.invalidateQueries({ queryKey: ['my-rides'] });
    },
    onError: (err) => {
      setPendingAction(null);
      pushToast('error', 'Failed to complete ride', getApiErrorMessage(err));
    },
  });

  const filtered = statusFilter === 'ALL' ? rides : rides.filter((r) => r.status === statusFilter);

  return (
    <AppLayout
      title="My Published Rides"
      subtitle="Track seat occupancy, incoming requests, and trip history."
      primaryAction={{ label: 'Publish Ride', to: '/publish-ride' }}
    >
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] w-fit mb-6">
        {(['ALL', 'ACTIVE', 'FULL', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              statusFilter === tab
                ? 'bg-[#102B3F] text-white dark:bg-[#18A999] dark:text-[#0B1620]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#102B3F] dark:hover:text-white'
            }`}
          >
            {tab === 'ALL' ? `All (${rides.length})` : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
          <p className="text-base font-semibold text-[#102B3F] dark:text-white">No rides in this category</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Publish an intercity ride to share open seats with fellow travellers.
          </p>
          <Link
            to="/publish-ride"
            className="mt-5 inline-flex items-center px-5 py-2.5 rounded-xl bg-[#102B3F] dark:bg-[#18A999] text-white dark:text-[#0B1620] text-sm font-semibold"
          >
            Publish a Ride
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ride) => (
            <div
              key={ride.id}
              className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5 sm:p-6"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mb-1.5">
                    <span>{formatShortDate(ride.departureDate)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ride.departureTime}</span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={ride.status} />
                  </div>
                  <Link
                    to={`/rides/${ride.id}`}
                    className="inline-flex items-center gap-2 text-lg font-bold text-[#102B3F] dark:text-white hover:text-[#18A999] transition-colors"
                  >
                    <span>{ride.origin}</span>
                    <ArrowRight className="h-4 w-4 text-[#18A999]" aria-hidden="true" />
                    <span>{ride.destination}</span>
                  </Link>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                    {ride.vehicle.brand} {ride.vehicle.model} · {ride.availableSeats} of {ride.totalOfferedSeats} seats open · ${ride.pricePerSeat}/seat
                    {ride.pendingRequestsCount ? ` · ${ride.pendingRequestsCount} pending request${ride.pendingRequestsCount === 1 ? '' : 's'}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    to={`/rides/${ride.id}`}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E3548] text-xs font-semibold text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636]"
                  >
                    Details
                  </Link>
                  {(ride.status === 'ACTIVE' || ride.status === 'FULL') && (
                    <>
                      <Link
                        to={`/rides/${ride.id}/edit`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E3548] text-xs font-semibold text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'complete', ride })}
                        disabled={completeMutation.isPending}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#18A999] text-xs font-semibold text-[#12897C] dark:text-[#4AD7C8] hover:bg-[#18A999]/10 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Complete
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingAction({ type: 'cancel', ride })}
                        disabled={cancelMutation.isPending}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction?.type === 'cancel' ? 'Cancel this ride?' : 'Mark journey completed?'}
        description={
          pendingAction?.type === 'cancel'
            ? `Cancelling ${pendingAction.ride.origin} → ${pendingAction.ride.destination} will automatically cancel all pending and confirmed bookings and notify affected passengers.`
            : pendingAction
              ? `Marking ${pendingAction.ride.origin} → ${pendingAction.ride.destination} as completed lets confirmed passengers leave ratings and closes seat availability.`
              : ''
        }
        confirmLabel={pendingAction?.type === 'cancel' ? 'Yes, Cancel Ride' : 'Mark Completed'}
        tone={pendingAction?.type === 'cancel' ? 'danger' : 'primary'}
        pending={cancelMutation.isPending || completeMutation.isPending}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (!pendingAction) return;
          if (pendingAction.type === 'cancel') {
            cancelMutation.mutate(pendingAction.ride.id);
          } else {
            completeMutation.mutate(pendingAction.ride.id);
          }
        }}
      />
    </AppLayout>
  );
}
