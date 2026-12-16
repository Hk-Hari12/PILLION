import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Car,
  Check,
  Clock,
  Phone,
  RefreshCw,
  Star,
  Users,
} from 'lucide-react';
import { api, extractApiData, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, BookingStatus, PublicUserDTO, ReviewDTO, RideDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { PublicLayout } from '../components/layout/PublicLayout';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { RouteSchematic } from '../components/ui/RouteSchematic';
import { StatusText } from '../components/ui/StatusText';
import { formatDuration, formatShortDate } from '../components/ui/RideCard';

interface RideDetailPayload {
  ride: RideDTO;
  driverReviews: ReviewDTO[];
  myBooking: {
    id: string;
    seatsRequested: number;
    totalPrice: number;
    status: BookingStatus;
    note: string;
    createdAt: string;
  } | null;
  confirmedPassengers: Array<{
    bookingId: string;
    seatsRequested: number;
    note: string;
    passenger: PublicUserDTO & { email?: string; phone?: string };
  }>;
}

export function RideDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);

  const [seatsRequested, setSeatsRequested] = useState(1);
  const [note, setNote] = useState('');
  const [confirmAction, setConfirmAction] = useState<'cancel' | 'complete' | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['ride-detail', id, user?.id ?? 'guest'],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await api.get<ApiResponse<RideDetailPayload>>(`/rides/${id}`);
      const payload = extractApiData<RideDetailPayload>(
        res.data,
        'Unable to load ride details. Please try again.',
      );
      if (!payload || !payload.ride) {
        throw new Error('Ride details were incomplete. Please try again.');
      }
      return payload;
    },
  });

  const bookMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/bookings', {
        rideId: id,
        seatsRequested,
        note: note.trim(),
      });
      return res.data;
    },
    onSuccess: () => {
      pushToast('success', 'Booking request sent', 'The driver will be notified to review your request.');
      queryClient.invalidateQueries({ queryKey: ['ride-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => {
      pushToast('error', 'Request could not be submitted', getApiErrorMessage(err));
    },
  });

  const cancelRideMutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/rides/${id}/cancel`);
    },
    onSuccess: () => {
      pushToast('info', 'Ride cancelled', 'All affected passengers have been notified.');
      setConfirmAction(null);
      queryClient.invalidateQueries({ queryKey: ['ride-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['my-rides'] });
    },
    onError: (err) => {
      setConfirmAction(null);
      pushToast('error', 'Unable to cancel ride', getApiErrorMessage(err));
    },
  });

  const completeRideMutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/rides/${id}/complete`);
    },
    onSuccess: () => {
      pushToast('success', 'Journey marked completed', 'Confirmed passengers can now rate this trip.');
      setConfirmAction(null);
      queryClient.invalidateQueries({ queryKey: ['ride-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['my-rides'] });
    },
    onError: (err) => {
      setConfirmAction(null);
      pushToast('error', 'Unable to complete ride', getApiErrorMessage(err));
    },
  });

  const handleBookSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/rides/${id}` } });
      return;
    }
    bookMutation.mutate();
  };

  const innerContent = (() => {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <div className="h-44 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
          <div className="h-56 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
        </div>
      );
    }

    if (isError || !data) {
      return (
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-[#102B3F] dark:text-white">
            {getApiErrorMessage(error, 'Ride not found')}
          </h2>
          <div className="mt-5 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#18A999] hover:bg-[#12897C] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <Link
              to="/find-rides"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#18A999]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to ride search
            </Link>
          </div>
        </div>
      );
    }

    const { ride, driverReviews, myBooking, confirmedPassengers } = data;
    const isDriver = user?.id === ride.driverId;
    const maxSelectable = Math.max(1, ride.availableSeats);
    const totalFare = ride.pricePerSeat * Math.min(seatsRequested, maxSelectable);

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/find-rides"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#102B3F] dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All Rides</span>
          </Link>
          <StatusText status={ride.status} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left main journey details */}
          <div className="lg:col-span-8 space-y-6">
            {/* Journey Header Card */}
            <section className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mb-3">
                <span className="inline-flex items-center gap-1.5 text-[#102B3F] dark:text-slate-200 font-semibold">
                  <Calendar className="h-3.5 w-3.5 text-[#18A999]" aria-hidden="true" />
                  {formatShortDate(ride.departureDate)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-[#102B3F] dark:text-slate-200 font-semibold">
                  <Clock className="h-3.5 w-3.5 text-[#18A999]" aria-hidden="true" />
                  {ride.departureTime}
                </span>
                <span aria-hidden="true">·</span>
                <span>{ride.distanceKm} km ({formatDuration(ride.estimatedDurationMin)})</span>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102B3F] dark:text-white tracking-tight">
                  {ride.origin}
                </h2>
                <ArrowRight className="h-6 w-6 text-[#18A999] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#102B3F] dark:text-white tracking-tight">
                  {ride.destination}
                </h2>
              </div>

              {ride.description && (
                <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ride.description}
                </p>
              )}

              {ride.preferences.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1E3548]">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Travel preferences
                  </p>
                  <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#102B3F] dark:text-slate-200">
                    {ride.preferences.map((pref) => (
                      <li key={pref} className="inline-flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 text-[#18A999]" aria-hidden="true" />
                        <span>{pref}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Route Corridor Schematic */}
            <RouteSchematic
              origin={ride.origin}
              destination={ride.destination}
              stops={ride.stops}
              departureTime={ride.departureTime}
              distanceKm={ride.distanceKm}
              estimatedDurationMin={ride.estimatedDurationMin}
            />

            {/* Vehicle Specifications */}
            <section className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6">
              <div className="flex items-center gap-2 mb-4">
                <Car className="h-4 w-4 text-[#18A999]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#102B3F] dark:text-white">Vehicle Details</h3>
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Make & Model</dt>
                  <dd className="font-semibold text-[#102B3F] dark:text-white mt-0.5">
                    {ride.vehicle.brand} {ride.vehicle.model}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Body Type</dt>
                  <dd className="font-semibold text-[#102B3F] dark:text-white mt-0.5">
                    {ride.vehicle.vehicleType}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Color</dt>
                  <dd className="font-semibold text-[#102B3F] dark:text-white mt-0.5">
                    {ride.vehicle.color}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Registration</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#102B3F] dark:text-white mt-0.5">
                    {ride.vehicle.registrationNumber || 'Visible after confirmation'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Driver Profile & Reviews */}
            <section className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6">
              <h3 className="text-sm font-bold text-[#102B3F] dark:text-white mb-4">Your Driver</h3>
              <div className="flex items-start gap-4">
                <Link to={`/drivers/${ride.driverId}`} className="shrink-0">
                  <Avatar name={ride.driver.fullName} src={ride.driver.profilePicture} size="lg" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/drivers/${ride.driverId}`}
                    className="text-base font-bold text-[#102B3F] dark:text-white hover:text-[#18A999] transition-colors"
                  >
                    {ride.driver.fullName}
                  </Link>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#102B3F] dark:text-white tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
                      {ride.driver.totalRatings > 0
                        ? `${ride.driver.averageRating.toFixed(1)} (${ride.driver.totalRatings} reviews)`
                        : 'New driver'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{ride.driver.totalCompletedRides} completed rides</span>
                  </div>
                  {ride.driver.bio && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                      {ride.driver.bio}
                    </p>
                  )}
                  {ride.driver.phone && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#18A999]">
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      {ride.driver.phone}
                    </p>
                  )}
                </div>
              </div>

              {driverReviews.length > 0 && (
                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-[#1E3548] space-y-4">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Recent passenger reviews
                  </h4>
                  {driverReviews.slice(0, 4).map((rev) => (
                    <div key={rev.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#102B3F] dark:text-white">
                          {rev.reviewer?.fullName || 'Verified passenger'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#102B3F] dark:text-slate-200">
                          <Star className="h-3 w-3 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right sticky booking / driver control column */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6">
              <div className="flex items-baseline justify-between pb-4 border-b border-slate-100 dark:border-[#1E3548]">
                <div>
                  <span className="font-mono tabular-nums text-3xl font-bold text-[#102B3F] dark:text-white">
                    ${ride.pricePerSeat}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 ml-1.5">per passenger</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12897C] dark:text-[#4AD7C8] tabular-nums">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {ride.availableSeats} / {ride.totalOfferedSeats} left
                </span>
              </div>

              {isDriver ? (
                <div className="mt-5 space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    You are the driver for this journey. Manage passenger requests or update ride status below.
                  </p>
                  <Link
                    to="/booking-requests"
                    className="w-full block text-center py-2.5 px-4 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] text-white font-semibold text-sm transition-colors"
                  >
                    Manage Booking Requests
                  </Link>
                  {(ride.status === 'ACTIVE' || ride.status === 'FULL') && (
                    <>
                      <Link
                        to={`/rides/${ride.id}/edit`}
                        className="w-full block text-center py-2 px-4 rounded-xl border border-slate-200 dark:border-[#1E3548] text-[#102B3F] dark:text-white text-xs font-semibold hover:bg-slate-50 dark:hover:bg-[#132636] transition-colors"
                      >
                        Edit Ride Details
                      </Link>
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setConfirmAction('complete')}
                          disabled={completeRideMutation.isPending}
                          className="py-2 px-3 rounded-xl border border-[#18A999] text-[#12897C] dark:text-[#4AD7C8] text-xs font-semibold hover:bg-[#18A999]/10 transition-colors cursor-pointer"
                        >
                          Mark Completed
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction('cancel')}
                          disabled={cancelRideMutation.isPending}
                          className="py-2 px-3 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                        >
                          Cancel Ride
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : myBooking && (myBooking.status === 'PENDING' || myBooking.status === 'ACCEPTED') ? (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Your request status</span>
                    <StatusText status={myBooking.status} />
                  </div>
                  <p className="text-sm text-[#102B3F] dark:text-white font-medium tabular-nums">
                    {myBooking.seatsRequested} seat{myBooking.seatsRequested === 1 ? '' : 's'} · Total ${myBooking.totalPrice}
                  </p>
                  <Link
                    to="/my-bookings"
                    className="w-full block text-center py-2.5 px-4 rounded-xl bg-[#102B3F] dark:bg-[#18A999] text-white dark:text-[#0B1620] font-semibold text-sm"
                  >
                    View in My Bookings
                  </Link>
                </div>
              ) : ride.status !== 'ACTIVE' || ride.availableSeats === 0 ? (
                <div className="mt-5">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    This ride is currently {ride.status.toLowerCase()} and no longer accepting new seat requests.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleBookSubmit} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="book-seats"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Number of seats
                    </label>
                    <select
                      id="book-seats"
                      value={seatsRequested}
                      onChange={(e) => setSeatsRequested(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                    >
                      {Array.from({ length: maxSelectable }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'seat' : 'seats'} (${n * ride.pricePerSeat})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="book-note"
                      className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
                    >
                      Note to driver (optional)
                    </label>
                    <textarea
                      id="book-note"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={300}
                      placeholder="Mention pickup landmark or luggage size..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                    />
                  </div>

                  <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100 dark:border-[#1E3548]">
                    <span className="text-slate-600 dark:text-slate-300">Estimated total</span>
                    <span className="font-mono tabular-nums text-lg font-bold text-[#102B3F] dark:text-white">
                      ${totalFare}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={bookMutation.isPending}
                    className="w-full py-3 px-4 rounded-xl bg-[#18A999] hover:bg-[#12897C] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {bookMutation.isPending
                      ? 'Sending request...'
                      : user
                        ? 'Request to Join'
                        : 'Sign In to Request Seat'}
                  </button>
                </form>
              )}
            </div>

            {/* Confirmed Passengers (Driver-only visibility) */}
            {isDriver && (
              <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5">
                <h3 className="text-sm font-bold text-[#102B3F] dark:text-white mb-3">
                  Confirmed Passengers ({confirmedPassengers.length})
                </h3>
                {confirmedPassengers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No confirmed passengers yet. Accepted requests will display contact info here.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-[#1E3548]">
                    {confirmedPassengers.map((p) => (
                      <li key={p.bookingId} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          <Avatar name={p.passenger.fullName} src={p.passenger.profilePicture} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#102B3F] dark:text-white truncate">
                              {p.passenger.fullName}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {p.seatsRequested} seat{p.seatsRequested === 1 ? '' : 's'}
                              {p.passenger.phone ? ` · ${p.passenger.phone}` : ''}
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </aside>
        </div>

        <ConfirmDialog
          open={Boolean(confirmAction)}
          title={confirmAction === 'cancel' ? 'Cancel this ride?' : 'Mark journey completed?'}
          description={
            confirmAction === 'cancel'
              ? 'All pending and confirmed passenger bookings will be cancelled and passengers will be notified.'
              : 'Confirmed passengers will be invited to leave a driver rating.'
          }
          confirmLabel={confirmAction === 'cancel' ? 'Yes, Cancel Ride' : 'Mark Completed'}
          tone={confirmAction === 'cancel' ? 'danger' : 'primary'}
          pending={cancelRideMutation.isPending || completeRideMutation.isPending}
          onCancel={() => setConfirmAction(null)}
          onConfirm={() => {
            if (confirmAction === 'cancel') cancelRideMutation.mutate();
            if (confirmAction === 'complete') completeRideMutation.mutate();
          }}
        />
      </div>
    );
  })();

  if (user) {
    return (
      <AppLayout
        title="Ride Details"
        subtitle="Review corridor stops, driver rating, and seat availability."
      >
        {innerContent}
      </AppLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">{innerContent}</div>
    </PublicLayout>
  );
}
