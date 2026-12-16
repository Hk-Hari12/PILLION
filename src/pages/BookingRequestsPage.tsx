import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, Mail, Phone, X } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, BookingDTO, BookingStatus } from '../shared/types';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusText } from '../components/ui/StatusText';
import { formatShortDate } from '../components/ui/RideCard';

export function BookingRequestsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [filter, setFilter] = useState<'ALL' | BookingStatus>('PENDING');
  const [confirmReject, setConfirmReject] = useState<BookingDTO | null>(null);

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['driver-requests'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ bookings: BookingDTO[] }>>('/bookings/driver-requests');
      return res.data.data.bookings;
    },
  });

  const acceptMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      await api.patch(`/bookings/${bookingId}/accept`);
    },
    onSuccess: () => {
      pushToast('success', 'Booking confirmed', 'Seat availability updated and passenger notified.');
      queryClient.invalidateQueries({ queryKey: ['driver-requests'] });
      queryClient.invalidateQueries({ queryKey: ['my-rides'] });
      queryClient.invalidateQueries({ queryKey: ['rides-search'] });
    },
    onError: (err) => pushToast('error', 'Unable to accept request', getApiErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      await api.patch(`/bookings/${bookingId}/reject`);
    },
    onSuccess: () => {
      pushToast('info', 'Request declined', 'The passenger has been notified.');
      setConfirmReject(null);
      queryClient.invalidateQueries({ queryKey: ['driver-requests'] });
    },
    onError: (err) => {
      setConfirmReject(null);
      pushToast('error', 'Unable to decline request', getApiErrorMessage(err));
    },
  });

  const filtered = filter === 'ALL' ? requests : requests.filter((r) => r.status === filter);
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <AppLayout
      title="Booking Requests"
      subtitle="Review passenger seat requests and view confirmed passenger contact details."
      primaryAction={{ label: 'My Rides', to: '/my-rides' }}
    >
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] w-fit mb-6">
        {(['PENDING', 'ACCEPTED', 'REJECTED', 'ALL'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab
                ? 'bg-[#102B3F] text-white dark:bg-[#18A999] dark:text-[#0B1620]'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#102B3F] dark:hover:text-white'
            }`}
          >
            {tab === 'PENDING'
              ? `Pending (${pendingCount})`
              : tab === 'ACCEPTED'
                ? 'Confirmed'
                : tab === 'ALL'
                  ? `All (${requests.length})`
                  : 'Declined'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
          <p className="text-base font-semibold text-[#102B3F] dark:text-white">
            No booking requests in this view
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            When passengers request seats on your rides, they will appear here for approval.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => (
            <div
              key={req.id}
              className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5 sm:p-6"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {req.ride && (
                      <>
                        <Link
                          to={`/rides/${req.ride.id}`}
                          className="inline-flex items-center gap-1.5 font-sans font-semibold text-[#102B3F] dark:text-white hover:text-[#18A999]"
                        >
                          <span>{req.ride.origin}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-[#18A999]" aria-hidden="true" />
                          <span>{req.ride.destination}</span>
                        </Link>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(req.ride.departureDate)}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <StatusText status={req.status} />
                  </div>

                  {req.passenger && (
                    <div className="flex items-start gap-3 pt-1">
                      <Avatar
                        name={req.passenger.fullName}
                        src={req.passenger.profilePicture}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#102B3F] dark:text-white">
                          {req.passenger.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          Requested {req.seatsRequested} seat{req.seatsRequested === 1 ? '' : 's'} · Total ${req.totalPrice} · {req.passenger.totalCompletedRides} trips
                        </p>
                        {req.note && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 italic">
                            “{req.note}”
                          </p>
                        )}
                        {req.status === 'ACCEPTED' && (req.passenger.phone || req.passenger.email) && (
                          <div className="flex flex-wrap items-center gap-4 mt-2 text-xs font-mono text-[#18A999]">
                            {req.passenger.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3 w-3" aria-hidden="true" />
                                {req.passenger.phone}
                              </span>
                            )}
                            {req.passenger.email && (
                              <span className="inline-flex items-center gap-1">
                                <Mail className="h-3 w-3" aria-hidden="true" />
                                {req.passenger.email}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {req.status === 'PENDING' && (
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => acceptMutation.mutate(req.id)}
                      disabled={acceptMutation.isPending}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#18A999] hover:bg-[#12897C] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReject(req)}
                      disabled={rejectMutation.isPending}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmReject)}
        title="Decline this seat request?"
        description={
          confirmReject?.passenger
            ? `${confirmReject.passenger.fullName} will be notified that their request for ${confirmReject.seatsRequested} seat(s) was declined.`
            : ''
        }
        confirmLabel="Decline Request"
        pending={rejectMutation.isPending}
        onCancel={() => setConfirmReject(null)}
        onConfirm={() => {
          if (confirmReject) rejectMutation.mutate(confirmReject.id);
        }}
      />
    </AppLayout>
  );
}
