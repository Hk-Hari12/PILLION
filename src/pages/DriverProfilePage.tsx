import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Calendar, Car, Star, Users } from 'lucide-react';
import { api, extractApiData, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, PublicUserDTO, ReviewDTO, VehicleDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { PublicLayout } from '../components/layout/PublicLayout';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar } from '../components/ui/Avatar';
import { formatShortDate } from '../components/ui/RideCard';

interface PublicProfilePayload {
  user: PublicUserDTO;
  vehicles: VehicleDTO[];
  reviews: ReviewDTO[];
}

export function DriverProfilePage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAuthStore((s) => s.user);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['public-profile', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await api.get<ApiResponse<PublicProfilePayload>>(`/users/${id}`);
      return extractApiData<PublicProfilePayload>(res.data, 'Unable to load driver profile.');
    },
  });

  const inner = (() => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          <div className="h-44 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
          <div className="h-44 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
        </div>
      );
    }

    if (isError || !data) {
      return (
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-3" />
          <p className="font-display text-lg font-bold text-[#102B3F] dark:text-white">
            {getApiErrorMessage(error, 'Driver profile not found.')}
          </p>
          <Link
            to="/find-rides"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#18A999]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Find Rides
          </Link>
        </div>
      );
    }

    const { user, vehicles, reviews } = data;

    return (
      <div className="space-y-6">
        <Link
          to="/find-rides"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#102B3F] dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Browse Rides</span>
        </Link>

        <section className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <Avatar name={user.fullName} src={user.profilePicture} size="xl" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-2xl font-bold text-[#102B3F] dark:text-white">
                  {user.fullName}
                </h2>
                <span className="text-xs font-semibold text-[#18A999] px-2.5 py-0.5 rounded-full bg-[#18A999]/10">
                  {user.role}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-semibold text-[#102B3F] dark:text-slate-200 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
                  {user.totalRatings > 0
                    ? `${user.averageRating.toFixed(1)} (${user.totalRatings} reviews)`
                    : 'New member'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{user.totalCompletedRides} completed trips</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Joined{' '}
                  {new Date(user.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              {user.bio && (
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  {user.bio}
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6">
            <h3 className="font-display text-base font-bold text-[#102B3F] dark:text-white mb-4 flex items-center gap-2">
              <Car className="h-4 w-4 text-[#18A999]" aria-hidden="true" />
              <span>Registered Vehicles ({vehicles.length})</span>
            </h3>
            {vehicles.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No vehicles listed.</p>
            ) : (
              <ul className="space-y-3">
                {vehicles.map((v) => (
                  <li
                    key={v.id}
                    className="p-3.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200/80 dark:border-[#1E3548]"
                  >
                    <p className="text-sm font-semibold text-[#102B3F] dark:text-white">
                      {v.brand} {v.model}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
                      <span>{v.vehicleType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{v.color}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        {v.totalSeats} seats
                      </span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6">
            <h3 className="font-display text-base font-bold text-[#102B3F] dark:text-white mb-4">
              Passenger Reviews ({reviews.length})
            </h3>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No reviews received yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#1E3548]">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          name={rev.reviewer?.fullName || 'Traveller'}
                          src={rev.reviewer?.profilePicture}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#102B3F] dark:text-white">
                            {rev.reviewer?.fullName || 'Verified passenger'}
                          </p>
                          <p className="text-xs text-slate-400">
                            {formatShortDate(rev.createdAt.slice(0, 10))}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-bold text-[#102B3F] dark:text-slate-200">
                        <Star className="h-3.5 w-3.5 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  })();

  if (currentUser) {
    return (
      <AppLayout title="Driver Profile" subtitle="Verified ratings, vehicles, and trip history.">
        {inner}
      </AppLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">{inner}</div>
    </PublicLayout>
  );
}
