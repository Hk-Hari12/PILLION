import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Mail, Star } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { profileUpdateSchema } from '../shared/rules';
import type { ApiResponse, UserDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar } from '../components/ui/Avatar';

type ProfileFormValues = {
  fullName: string;
  phone: string;
  bio: string;
  profilePicture: string | null;
};

export function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  const [serverError, setServerError] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ['user-profile-summary'],
    queryFn: async () => {
      const res = await api.get<
        ApiResponse<{
          user: UserDTO;
          summary: {
            vehiclesCount: number;
            publishedRidesCount: number;
            activeRidesCount: number;
            bookingsCount: number;
            acceptedBookingsCount: number;
          };
        }>
      >('/users/profile');
      return res.data.data;
    },
  });

  const current = data?.user || user;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileUpdateSchema) as any,
    defaultValues: {
      fullName: current?.fullName || '',
      phone: current?.phone || '',
      bio: current?.bio || '',
      profilePicture: current?.profilePicture || '',
    },
  });

  useEffect(() => {
    if (current) {
      reset({
        fullName: current.fullName,
        phone: current.phone,
        bio: current.bio,
        profilePicture: current.profilePicture || '',
      });
    }
  }, [current, reset]);

  const onSubmit = async (values: ProfileFormValues) => {
    setServerError(null);
    try {
      const res = await api.put<ApiResponse<{ user: UserDTO }>>('/users/profile', {
        ...values,
        profilePicture: values.profilePicture?.trim() ? values.profilePicture.trim() : null,
      });
      setUser(res.data.data.user);
      pushToast('success', 'Profile saved', 'Your account details have been updated.');
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Could not update profile.'));
    }
  };

  return (
    <AppLayout
      title="User Profile"
      subtitle="Manage your personal information, bio, and driver reputation."
      primaryAction={{ label: 'My Vehicles', to: '/vehicles' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Account Overview */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 space-y-5">
          {current && (
            <>
              <div className="flex items-center gap-4">
                <Avatar name={current.fullName} src={current.profilePicture} size="xl" />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-[#102B3F] dark:text-white truncate">
                    {current.fullName}
                  </h2>
                  <p className="text-xs font-semibold text-[#18A999] mt-0.5">{current.role}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{current.email}</span>
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-[#1E3548] text-sm">
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Average Rating</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#102B3F] dark:text-white mt-1 flex items-center gap-1">
                    <Star className="h-4 w-4 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
                    <span>{current.totalRatings > 0 ? current.averageRating.toFixed(1) : 'New'}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Completed Rides</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#102B3F] dark:text-white mt-1">
                    {current.totalCompletedRides}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Vehicles</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#102B3F] dark:text-white mt-1">
                    {data?.summary.vehiclesCount ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Published Rides</dt>
                  <dd className="font-mono tabular-nums font-bold text-[#102B3F] dark:text-white mt-1">
                    {data?.summary.publishedRidesCount ?? 0}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-slate-100 dark:border-[#1E3548] text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <p className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Member since{' '}
                    {new Date(current.createdAt).toLocaleDateString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </p>
                <p className="font-mono text-[11px] text-slate-400 truncate">ID: {current.id}</p>
              </div>
            </>
          )}
        </section>

        {/* Edit Profile Form */}
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 sm:p-8">
          <h2 className="font-display text-lg font-bold text-[#102B3F] dark:text-white mb-5">
            Update profile details
          </h2>

          {serverError && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                  Full name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  {...register('fullName')}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
                />
                {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                  Phone number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  {...register('phone')}
                  placeholder="+1 (415) 555-0190"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
                />
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="prof-pic" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Profile picture URL (optional)
              </label>
              <input
                id="prof-pic"
                type="url"
                {...register('profilePicture')}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                About you
              </label>
              <textarea
                id="prof-bio"
                rows={4}
                {...register('bio')}
                placeholder="Tell fellow travellers about your driving style, music taste, or regular routes..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
              />
              {errors.bio && <p className="text-xs text-red-600 mt-1">{errors.bio.message}</p>}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </AppLayout>
  );
}
