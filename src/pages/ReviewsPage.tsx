import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, PublicUserDTO, ReviewDTO } from '../shared/types';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';
import { Avatar } from '../components/ui/Avatar';
import { formatShortDate } from '../components/ui/RideCard';

interface MyReviewsPayload {
  received: ReviewDTO[];
  written: ReviewDTO[];
  pendingReviewBookings: Array<{
    bookingId: string;
    rideId: string;
    origin: string;
    destination: string;
    departureDate: string;
    driver: PublicUserDTO;
  }>;
}

export function ReviewsPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const [activeTab, setActiveTab] = useState<'pending' | 'received' | 'written'>('pending');
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['my-reviews'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<MyReviewsPayload>>('/reviews/my-reviews');
      return res.data.data;
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (payload: { bookingId: string; rating: number; comment: string }) => {
      await api.post('/reviews', payload);
    },
    onSuccess: () => {
      pushToast('success', 'Review submitted', 'Thank you for sharing feedback with the community.');
      queryClient.invalidateQueries({ queryKey: ['my-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => pushToast('error', 'Could not submit review', getApiErrorMessage(err)),
  });

  const pending = data?.pendingReviewBookings ?? [];
  const received = data?.received ?? [];
  const written = data?.written ?? [];

  return (
    <AppLayout
      title="Reviews & Ratings"
      subtitle="Rate drivers after completed trips and track feedback on your journeys."
      primaryAction={{ label: 'My Bookings', to: '/my-bookings' }}
    >
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] w-fit mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'pending'
              ? 'bg-[#102B3F] text-white dark:bg-[#18A999] dark:text-[#0B1620]'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Awaiting Review ({pending.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('received')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'received'
              ? 'bg-[#102B3F] text-white dark:bg-[#18A999] dark:text-[#0B1620]'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Received as Driver ({received.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('written')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'written'
              ? 'bg-[#102B3F] text-white dark:bg-[#18A999] dark:text-[#0B1620]'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Written by You ({written.length})
        </button>
      </div>

      {isLoading ? (
        <div className="h-44 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
      ) : activeTab === 'pending' ? (
        pending.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
            <p className="text-base font-semibold text-[#102B3F] dark:text-white">
              No completed rides waiting for a review
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Once a driver marks your confirmed ride as completed, you can leave a rating here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map((item) => {
              const selectedRating = ratings[item.bookingId] ?? 5;
              const comment = comments[item.bookingId] ?? '';
              return (
                <div
                  key={item.bookingId}
                  className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={item.driver.fullName} src={item.driver.profilePicture} size="md" />
                      <div>
                        <p className="text-sm font-bold text-[#102B3F] dark:text-white">
                          Rate {item.driver.fullName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.origin} → {item.destination} · {formatShortDate(item.departureDate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRatings((prev) => ({ ...prev, [item.bookingId]: star }))}
                          aria-label={`Rate ${star} out of 5 stars`}
                          className="p-1 cursor-pointer"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              star <= selectedRating
                                ? 'fill-[#F4B942] text-[#F4B942]'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) =>
                      setComments((prev) => ({ ...prev, [item.bookingId]: e.target.value }))
                    }
                    placeholder="Share how punctual, comfortable, and communicative the journey was..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={submitMutation.isPending || comment.trim().length < 6}
                      onClick={() =>
                        submitMutation.mutate({
                          bookingId: item.bookingId,
                          rating: selectedRating,
                          comment: comment.trim(),
                        })
                      }
                      className="px-5 py-2 rounded-xl bg-[#102B3F] dark:bg-[#18A999] text-white dark:text-[#0B1620] text-xs font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      Submit Review
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-4">
          {(activeTab === 'received' ? received : written).length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
              <p className="text-sm font-semibold text-[#102B3F] dark:text-white">
                No reviews in this list yet
              </p>
            </div>
          ) : (
            (activeTab === 'received' ? received : written).map((rev) => {
              const person = activeTab === 'received' ? rev.reviewer : rev.driver;
              return (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={person?.fullName || 'Traveller'} src={person?.profilePicture} size="md" />
                      <div>
                        <p className="text-sm font-bold text-[#102B3F] dark:text-white">
                          {person?.fullName || 'PILLION Member'}
                        </p>
                        {rev.rideSummary && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {rev.rideSummary.origin} → {rev.rideSummary.destination} · {formatShortDate(rev.rideSummary.departureDate)}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-sm font-bold text-[#102B3F] dark:text-white">
                      <Star className="h-4 w-4 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}
    </AppLayout>
  );
}
