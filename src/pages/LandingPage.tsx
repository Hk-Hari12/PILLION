import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import type { ApiResponse, RideDTO } from '../shared/types';
import { PublicLayout } from '../components/layout/PublicLayout';
import { RideCard } from '../components/ui/RideCard';

const HERO_IMAGE = '/src/assets/images/hero_roadtrip_coastal_1796629066182.jpg';

export function LandingPage() {
  const navigate = useNavigate();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [passengers, setPassengers] = useState('1');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const { data: featuredRides = [], isLoading } = useQuery({
    queryKey: ['featured-rides'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ rides: RideDTO[] }>>('/rides/search');
      return res.data.data.rides.slice(0, 4);
    },
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (origin.trim()) params.set('origin', origin.trim());
    if (destination.trim()) params.set('destination', destination.trim());
    if (date) params.set('date', date);
    if (passengers) params.set('passengers', passengers);
    navigate(`/find-rides?${params.toString()}`);
  };

  return (
    <PublicLayout>
      {/* Hero Section: Full-width split canvas with focal coastal photograph */}
      <section className="relative bg-[#102B3F] text-white overflow-hidden">
        {!heroImgFailed && (
          <img
            src={HERO_IMAGE}
            alt="Deep navy SUV cruising along a scenic coastal highway at golden hour"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#102B3F]/95 via-[#102B3F]/75 to-[#102B3F]/35"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="max-w-2xl">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              Travel Together. Go Anywhere.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              Share empty seats on intercity drives with rated drivers and verified companions.
              Split fuel fairly, cut highway emissions, and turn long stretches into better trips.
            </p>
          </div>

          {/* Interactive Ride Search Bar */}
          <form
            onSubmit={handleSearch}
            aria-label="Search available rides"
            className="mt-10 bg-white dark:bg-[#112231] rounded-2xl p-3 sm:p-4 shadow-xl border border-slate-200/80 dark:border-[#1E3548] max-w-5xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-3">
                <label
                  htmlFor="hero-origin"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 px-1"
                >
                  Leaving from
                </label>
                <div className="relative">
                  <MapPin className="h-4 w-4 text-[#18A999] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="hero-origin"
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="San Francisco, Seattle..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                  />
                </div>
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="hero-destination"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 px-1"
                >
                  Going to
                </label>
                <div className="relative">
                  <MapPin className="h-4 w-4 text-[#102B3F] dark:text-[#F4B942] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="hero-destination"
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="Lake Tahoe, Portland..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                  />
                </div>
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="hero-date"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 px-1"
                >
                  Travel date
                </label>
                <input
                  id="hero-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                />
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="hero-passengers"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5 px-1"
                >
                  Passengers
                </label>
                <div className="relative">
                  <Users className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <select
                    id="hero-passengers"
                    value={passengers}
                    onChange={(e) => setPassengers(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'seat' : 'seats'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="lg:col-span-2">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#18A999] hover:bg-[#12897C] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>Search Rides</span>
                </button>
              </div>
            </div>
          </form>

          {/* Compact quantitative trust strip below search */}
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs sm:text-sm text-slate-200">
            <span className="tabular-nums font-medium">Direct driver approval on every seat</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="tabular-nums font-medium">Upfront per-seat cost sharing</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="tabular-nums font-medium">Post-trip verified community ratings</span>
          </div>
        </div>
      </section>

      {/* Upcoming Departures from PostgreSQL */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B3F] dark:text-white tracking-tight">
              Upcoming shared departures
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-1.5">
              Live seats published by PILLION drivers across popular intercity corridors.
            </p>
          </div>
          <Link
            to="/find-rides"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#18A999] hover:text-[#12897C] whitespace-nowrap"
          >
            <span>Browse all rides</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-44 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse"
              />
            ))}
          </div>
        ) : featuredRides.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featuredRides.map((ride) => (
              <RideCard key={ride.id} ride={ride} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
            <p className="text-base font-semibold text-[#102B3F] dark:text-white">
              No upcoming rides published yet
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Be the first driver to offer seats along your next intercity drive.
            </p>
            <Link
              to="/publish-ride"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#102B3F] text-white text-sm font-semibold hover:bg-[#1A3E59] transition-colors"
            >
              Publish a Ride
            </Link>
          </div>
        )}
      </section>

      {/* How PILLION Works — Editorial numbered flow */}
      <section className="bg-white dark:bg-[#0E1D2B] border-y border-slate-200/80 dark:border-[#1E3548]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B3F] dark:text-white tracking-tight">
              Built around clarity for both drivers and passengers
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
              One account lets you book seats as a passenger and fill empty seats whenever you drive.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            <div className="space-y-2.5">
              <p className="font-mono text-sm font-semibold text-[#18A999]">01.</p>
              <h3 className="font-display text-lg font-bold text-[#102B3F] dark:text-white">
                Match routes, not detours
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Filter departures by corridor, travel date, seat count, fare ceiling, and driver rating.
                Inspect stops, vehicle specs, and cabin preferences before requesting.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-sm font-semibold text-[#18A999]">02.</p>
              <h3 className="font-display text-lg font-bold text-[#102B3F] dark:text-white">
                Atomic seat confirmation
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Drivers review passenger profiles and approve requests directly. Seat inventory updates
                immediately upon acceptance and restores automatically on cancellations.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="font-mono text-sm font-semibold text-[#18A999]">03.</p>
              <h3 className="font-display text-lg font-bold text-[#102B3F] dark:text-white">
                Reputation earned mile by mile
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                After every completed trip, confirmed passengers leave a single verified review that
                builds transparent driver profiles across the platform.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Driver CTA Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="rounded-3xl bg-[#102B3F] text-white p-8 sm:p-12 lg:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#6EE7DC] mb-3">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Driving out of town this week?</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Turn empty back seats into shared fuel costs
            </h2>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              Register your vehicle once, set your departure schedule and per-seat contribution,
              and approve the companions who best fit your trip.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to="/publish-ride"
              className="px-6 py-3 rounded-xl bg-[#18A999] hover:bg-[#149385] text-[#0B1620] font-semibold text-sm transition-colors whitespace-nowrap"
            >
              Publish a Ride
            </Link>
            <Link
              to="/about"
              className="px-6 py-3 rounded-xl border border-white/20 hover:bg-white/10 text-white font-semibold text-sm transition-colors whitespace-nowrap"
            >
              How Safety Works
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
