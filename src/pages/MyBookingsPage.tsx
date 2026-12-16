import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Phone, Star, XCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, BookingDTO, BookingStatus } from '../shared/types';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusText } from '../components/ui/StatusText';
import { formatShortDate } from '../components/ui/RideCard';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [confirmCancelBooking, setConfirmCancelBooking] = useState<BookingDTO | null>(null);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ bookings: BookingDTO[] }>>('/bookings/my-bookings');
      return res.data.data.bookings;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      await api.patch(`/bookings/${bookingId}/cancel`);
    },
    onSuccess: () => {
      pushToast('info', 'Booking cancelled', 'Any confirmed seats have been restored to the ride.');
      setConfirmCancelBooking(null);
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['rides-search'] });
    },
    onError: (err) => {
      setConfirmCancelBooking(null);
      pushToast('error', 'Unable to cancel booking', getApiErrorMessage(err));
    },
  });

  const filtered =
    statusFilter === 'ALL' ? bookings : bookings.filter((b) => b.status === statusFilter);

  return (
    <AppLayout
      title="My Bookings"
      subtitle="Follow your seat requests, confirmed driver contacts, and trip history."
      primaryAction={{ label: 'Find Rides', to: '/find-rides' }}
    >
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] w-fit mb-6">
        {(['ALL', 'PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'] as const).map((tab) => (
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
            {tab === 'ALL' ? `All (${bookings.length})` : tab === 'ACCEPTED' ? 'Confirmed' : tab.charAt(0) + tab.slice(1).toLowerCase()}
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
          <p className="text-base font-semibold text-[#102B3F] dark:text-white">No bookings found</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browse available intercity rides and request your seat in seconds.
          </p>
          <Link
            to="/find-rides"
            className="mt-5 inline-flex items-center px-5 py-2.5 rounded-xl bg-[#102B3F] dark:bg-[#18A999] text-white dark:text-[#0B1620] text-sm font-semibold"
          >
            Find Rides
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => {
            const ride = booking.ride;
            const canCancel =
              (booking.status === 'PENDING' || booking.status === 'ACCEPTED') &&
              ride?.status !== 'COMPLETED';
            const canReview =
              booking.status === 'ACCEPTED' && ride?.status === 'COMPLETED' && !booking.hasReview;

            return (
              <div
                key={booking.id}
                className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5 sm:p-6"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span>{ride ? formatShortDate(ride.departureDate) : ''}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ride?.departureTime}</span>
                      <span aria-hidden="true">·</span>
                      <StatusText status={booking.status} />
                      {ride?.status === 'COMPLETED' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <StatusText status="COMPLETED" />
                        </>
                      )}
                    </div>

                    {ride && (
                      <Link
                        to={`/rides/${ride.id}`}
                        className="inline-flex items-center gap-2 text-lg font-bold text-[#102B3F] dark:text-white hover:text-[#18A999] transition-colors"
                      >
                        <span>{ride.origin}</span>
                        <ArrowRight className="h-4 w-4 text-[#18A999]" aria-hidden="true" />
                        <span>{ride.destination}</span>
                      </Link>
                    )}

                    {ride && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Avatar
                          name={ride.driver.fullName}
                          src={ride.driver.profilePicture}
                          size="sm"
                        />
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          <span className="font-semibold text-[#102B3F] dark:text-white">
                            {ride.driver.fullName}
                          </span>
                          <span className="mx-1.5">·</span>
                          <span>
                            {ride.vehicle.brand} {ride.vehicle.model} ({ride.vehicle.color})
                          </span>
                          {ride.driver.phone && (
                            <span className="ml-2 inline-flex items-center gap-1 font-mono font-semibold text-[#18A999]">
                              <Phone className="h-3 w-3" aria-hidden="true" />
                              {ride.driver.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:items-end gap-2 shrink-0">
                    <p className="font-mono tabular-nums text-lg font-bold text-[#102B3F] dark:text-white">
                      ${booking.totalPrice}
                      <span className="text-xs font-sans font-normal text-slate-500 ml-1">
                        ({booking.seatsRequested} seat{booking.seatsRequested === 1 ? '' : 's'})
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {canReview && (
                        <Link
                          to="/reviews"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4B942] text-[#102B3F] text-xs font-semibold hover:brightness-95"
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden="true" />
                          Leave Review
                        </Link>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelBooking(booking)}
                          disabled={cancelMutation.isPending}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmCancelBooking)}
        title="Cancel this seat booking?"
        description={
          confirmCancelBooking?.status === 'ACCEPTED'
            ? 'Your confirmed seats will be released back to the ride and the driver will be notified.'
            : 'Your pending seat request will be withdrawn and the driver will be notified.'
        }
        confirmLabel="Cancel Booking"
        pending={cancelMutation.isPending}
        onCancel={() => setConfirmCancelBooking(null)}
        onConfirm={() => {
          if (confirmCancelBooking) cancelMutation.mutate(confirmCancelBooking.id);
        }}
      />
    </AppLayout>
  );
}
