import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarCheck,
  Car,
  ClipboardList,
  Compass,
  Star,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ApiResponse, BookingDTO, RideDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { AppLayout } from '../components/layout/AppLayout';
import { RideCard, formatShortDate } from '../components/ui/RideCard';
import { StatusText } from '../components/ui/StatusText';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const { data: myRides = [], isLoading: ridesLoading } = useQuery({
    queryKey: ['my-rides'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ rides: RideDTO[] }>>('/rides/my-rides');
      return res.data.data.rides;
    },
  });

  const { data: myBookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ bookings: BookingDTO[] }>>('/bookings/my-bookings');
      return res.data.data.bookings;
    },
  });

  const { data: incomingRequests = [] } = useQuery({
    queryKey: ['driver-requests'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ bookings: BookingDTO[] }>>('/bookings/driver-requests');
      return res.data.data.bookings;
    },
  });

  const pendingIncomingCount = incomingRequests.filter((b) => b.status === 'PENDING').length;
  const activeRidesCount = myRides.filter((r) => r.status === 'ACTIVE' || r.status === 'FULL').length;
  const activeBookingsCount = myBookings.filter(
    (b) => b.status === 'PENDING' || b.status === 'ACCEPTED',
  ).length;

  return (
    <AppLayout
      title={`Welcome back, ${user?.fullName.split(' ')[0] || 'Traveller'}`}
      subtitle="Manage your upcoming rides, seat requests, and vehicles in one place."
      primaryAction={{ label: 'Publish Ride', to: '/publish-ride' }}
    >
      {/* 4-column KPI overview strip */}
      <section aria-label="Account summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Bookings</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#102B3F] dark:text-white mt-2">
            {activeBookingsCount}
          </p>
          <Link to="/my-bookings" className="text-xs font-medium text-[#18A999] mt-2 inline-block">
            View bookings →
          </Link>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Published Rides</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#102B3F] dark:text-white mt-2">
            {activeRidesCount}
          </p>
          <Link to="/my-rides" className="text-xs font-medium text-[#18A999] mt-2 inline-block">
            Manage rides →
          </Link>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Requests</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#102B3F] dark:text-white mt-2">
            {pendingIncomingCount}
          </p>
          <Link to="/booking-requests" className="text-xs font-medium text-[#18A999] mt-2 inline-block">
            Review queue →
          </Link>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Driver Rating</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#102B3F] dark:text-white mt-2 flex items-center gap-1.5">
            <Star className="h-5 w-5 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
            <span>{user && user.totalRatings > 0 ? user.averageRating.toFixed(1) : 'New'}</span>
          </p>
          <Link to="/reviews" className="text-xs font-medium text-[#18A999] mt-2 inline-block">
            {user?.totalCompletedRides ?? 0} completed trips →
          </Link>
        </div>
      </section>

      {/* Quick actions row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
        <Link
          to="/find-rides"
          className="flex items-center gap-3 p-4 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] hover:border-[#18A999] transition-colors"
        >
          <Compass className="h-5 w-5 text-[#18A999] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#102B3F] dark:text-white">Find a Ride</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Search upcoming seats</p>
          </div>
        </Link>
        <Link
          to="/publish-ride"
          className="flex items-center gap-3 p-4 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] hover:border-[#18A999] transition-colors"
        >
          <CalendarCheck className="h-5 w-5 text-[#18A999] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#102B3F] dark:text-white">Publish a Ride</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Offer open seats</p>
          </div>
        </Link>
        <Link
          to="/vehicles"
          className="flex items-center gap-3 p-4 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] hover:border-[#18A999] transition-colors"
        >
          <Car className="h-5 w-5 text-[#18A999] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#102B3F] dark:text-white">My Vehicles</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Add or update cars</p>
          </div>
        </Link>
        <Link
          to="/booking-requests"
          className="flex items-center gap-3 p-4 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] hover:border-[#18A999] transition-colors"
        >
          <ClipboardList className="h-5 w-5 text-[#18A999] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#102B3F] dark:text-white">Seat Requests</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {pendingIncomingCount} awaiting review
            </p>
          </div>
        </Link>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Passenger Bookings */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#102B3F] dark:text-white">
              Your upcoming bookings
            </h2>
            <Link to="/my-bookings" className="text-xs font-semibold text-[#18A999] hover:text-[#12897C]">
              See all
            </Link>
          </div>

          {bookingsLoading ? (
            <div className="h-36 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
          ) : myBookings.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 text-center">
              <p className="text-sm font-semibold text-[#102B3F] dark:text-white">
                No seat bookings yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Search available rides to request a seat with a verified driver.
              </p>
              <Link
                to="/find-rides"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#18A999] hover:text-[#12897C]"
              >
                <span>Find available rides</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] divide-y divide-slate-100 dark:divide-[#1E3548]">
              {myBookings.slice(0, 4).map((b) => (
                <Link
                  key={b.id}
                  to={`/rides/${b.rideId}`}
                  className="block p-4 hover:bg-slate-50 dark:hover:bg-[#132636] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#102B3F] dark:text-white truncate">
                      {b.ride?.origin} → {b.ride?.destination}
                    </p>
                    <StatusText status={b.status} />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span>{b.ride ? formatShortDate(b.ride.departureDate) : ''}</span>
                    <span aria-hidden="true">·</span>
                    <span>{b.seatsRequested} seat{b.seatsRequested === 1 ? '' : 's'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#102B3F] dark:text-slate-200">
                      ${b.totalPrice}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recent Driver Published Rides */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#102B3F] dark:text-white">
              Rides you published
            </h2>
            <Link to="/my-rides" className="text-xs font-semibold text-[#18A999] hover:text-[#12897C]">
              Manage all
            </Link>
          </div>

          {ridesLoading ? (
            <div className="h-36 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
          ) : myRides.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 text-center">
              <p className="text-sm font-semibold text-[#102B3F] dark:text-white">
                You have not published a ride yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Register a vehicle and share open seats on your next intercity drive.
              </p>
              <Link
                to="/publish-ride"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#18A999] hover:text-[#12897C]"
              >
                <span>Publish your first ride</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myRides.slice(0, 2).map((ride) => (
                <RideCard key={ride.id} ride={ride} showStatus />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
