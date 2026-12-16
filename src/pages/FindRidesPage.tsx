import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeftRight, ChevronLeft, ChevronRight, MapPin, RotateCcw, Search, SlidersHorizontal, Users } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import type { ApiResponse, RideDTO } from '../shared/types';
import { useAuthStore } from '../store/authStore';
import { PublicLayout } from '../components/layout/PublicLayout';
import { AppLayout } from '../components/layout/AppLayout';
import { RideCard } from '../components/ui/RideCard';

export function FindRidesPage() {
  const user = useAuthStore((s) => s.user);
  const [searchParams, setSearchParams] = useSearchParams();

  const [origin, setOrigin] = useState(searchParams.get('origin') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [passengers, setPassengers] = useState(searchParams.get('passengers') || '1');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [departureWindow, setDepartureWindow] = useState(searchParams.get('departureWindow') || 'all');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '0');
  const [sort, setSort] = useState(searchParams.get('sort') || 'departure_asc');

  const todayIso = new Date().toISOString().slice(0, 10);

  const queryObject = {
    origin: searchParams.get('origin') || '',
    destination: searchParams.get('destination') || '',
    date: searchParams.get('date') || '',
    passengers: searchParams.get('passengers') || '1',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    departureWindow: searchParams.get('departureWindow') || 'all',
    minRating: searchParams.get('minRating') || '0',
    sort: searchParams.get('sort') || 'departure_asc',
    page: searchParams.get('page') || '0',
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['rides-search', queryObject],
    queryFn: async () => {
      const params: Record<string, string> = {};
      Object.entries(queryObject).forEach(([k, v]) => {
        if (v && v !== 'all' && !(k === 'minRating' && v === '0')) params[k] = v;
      });
      const res = await api.get<ApiResponse<{ rides: RideDTO[]; total: number; page: number; totalPages: number }>>(
        '/rides/search',
        { params },
      );
      return res.data.data;
    },
  });

  const applyFilters = (overrides?: Partial<typeof queryObject>) => {
    const next = {
      origin,
      destination,
      date,
      passengers,
      minPrice,
      maxPrice,
      departureWindow,
      minRating,
      sort,
      page: '0',
      ...overrides,
    };
    const nextParams = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (
        v &&
        v !== 'all' &&
        !(k === 'minRating' && v === '0') &&
        !(k === 'passengers' && v === '1') &&
        !(k === 'sort' && v === 'departure_asc') &&
        !(k === 'page' && v === '0')
      ) {
        nextParams.set(k, v);
      }
    });
    setSearchParams(nextParams);
  };

  const handleSwapCities = () => {
    const prevOrigin = origin;
    const prevDest = destination;
    setOrigin(prevDest);
    setDestination(prevOrigin);
    applyFilters({ origin: prevDest, destination: prevOrigin });
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    applyFilters();
  };

  const handleReset = () => {
    setOrigin('');
    setDestination('');
    setDate('');
    setPassengers('1');
    setMinPrice('');
    setMaxPrice('');
    setDepartureWindow('all');
    setMinRating('0');
    setSort('departure_asc');
    setSearchParams(new URLSearchParams());
  };

  const content = (
    <div className={user ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10'}>
      {!user && (
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-[#102B3F] dark:text-white tracking-tight">
            Find a Ride
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Search live intercity journeys published by PILLION drivers.
          </p>
        </div>
      )}

      {/* Search bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-4 sm:p-5 mb-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3">
            <label htmlFor="search-origin" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Starting location
            </label>
            <div className="relative">
              <MapPin className="h-4 w-4 text-[#18A999] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="search-origin"
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Any origin city"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="search-dest" className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                Destination
              </label>
              <button
                type="button"
                onClick={handleSwapCities}
                aria-label="Swap starting location and destination"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#18A999] hover:text-[#12897C] cursor-pointer"
              >
                <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                Swap
              </button>
            </div>
            <div className="relative">
              <MapPin className="h-4 w-4 text-[#102B3F] dark:text-[#F4B942] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="search-dest"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Any destination city"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="search-date" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Travel date
            </label>
            <input
              id="search-date"
              type="date"
              min={todayIso}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="search-passengers" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Seats needed
            </label>
            <div className="relative">
              <Users className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <select
                id="search-passengers"
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}+ {n === 1 ? 'seat' : 'seats'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search</span>
            </button>
          </div>
        </div>
      </form>

      {/* Main layout: Sidebar filters + results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filters panel */}
        <aside className="lg:col-span-3 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#18A999]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#102B3F] dark:text-white">Filters & Sort</h2>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#102B3F] dark:hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Sort by
            </label>
            <select
              id="filter-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                applyFilters({ sort: e.target.value });
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
            >
              <option value="departure_asc">Earliest departure</option>
              <option value="price_asc">Lowest price</option>
              <option value="rating_desc">Highest-rated driver</option>
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Price range ($)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                aria-label="Minimum price"
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono tabular-nums text-[#102B3F] dark:text-white"
              />
              <input
                aria-label="Maximum price"
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max"
                className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono tabular-nums text-[#102B3F] dark:text-white"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Departure time
            </p>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620]">
              {[
                { value: 'all', label: 'Any time' },
                { value: 'morning', label: 'Morning' },
                { value: 'afternoon', label: 'Afternoon' },
                { value: 'evening', label: 'Evening' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setDepartureWindow(opt.value);
                    applyFilters({ departureWindow: opt.value });
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    departureWindow === opt.value
                      ? 'bg-white dark:bg-[#18A999] text-[#102B3F] dark:text-[#0B1620] shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#102B3F] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="filter-rating" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Minimum driver rating
            </label>
            <select
              id="filter-rating"
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                applyFilters({ minRating: e.target.value });
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white"
            >
              <option value="0">Any rating</option>
              <option value="4">4.0+ stars</option>
              <option value="4.5">4.5+ stars</option>
              <option value="4.8">4.8+ stars</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => applyFilters()}
            className="w-full py-2 px-4 rounded-xl border border-[#102B3F] dark:border-[#18A999] text-xs font-semibold text-[#102B3F] dark:text-[#6EE7DC] hover:bg-[#102B3F] hover:text-white dark:hover:bg-[#18A999] dark:hover:text-[#0B1620] transition-colors cursor-pointer"
          >
            Apply Price Filter
          </button>
        </aside>

        {/* Results column */}
        <div className="lg:col-span-9 space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
            <p className="tabular-nums font-medium">
              {isLoading
                ? 'Searching rides...'
                : `${data?.total ?? 0} available ${data?.total === 1 ? 'ride' : 'rides'} found`}
            </p>
          </div>

          {isError ? (
            <div
              role="alert"
              className="rounded-2xl bg-white dark:bg-[#112231] border border-red-200 dark:border-red-900/60 p-8 text-center"
            >
              <AlertCircle className="h-7 w-7 text-red-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#102B3F] dark:text-white">
                {getApiErrorMessage(error, 'Could not load rides.')}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 px-4 py-2 rounded-lg bg-[#102B3F] text-white text-xs font-semibold cursor-pointer"
              >
                Retry Search
              </button>
            </div>
          ) : isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse"
                />
              ))}
            </div>
          ) : data && data.rides.length > 0 ? (
            <div className="space-y-4">
              {data.rides.map((ride) => (
                <RideCard key={ride.id} ride={ride} />
              ))}
              {data.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={(data.page ?? 0) <= 0}
                    onClick={() => applyFilters({ page: String(Math.max(0, (data.page ?? 0) - 1)) })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E3548] text-xs font-semibold text-[#102B3F] dark:text-white disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </button>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Page {(data.page ?? 0) + 1} of {data.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={(data.page ?? 0) + 1 >= data.totalPages}
                    onClick={() => applyFilters({ page: String((data.page ?? 0) + 1) })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#1E3548] text-xs font-semibold text-[#102B3F] dark:text-white disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center">
              <p className="text-base font-semibold text-[#102B3F] dark:text-white">
                No matching rides found
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Try broadening your origin, destination, date, or price ceiling to see more upcoming departures.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-5 px-4 py-2 rounded-xl bg-[#102B3F] dark:bg-[#18A999] text-white dark:text-[#0B1620] text-xs font-semibold cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (user) {
    return (
      <AppLayout
        title="Find Rides"
        subtitle="Discover and compare seats across upcoming intercity routes."
        primaryAction={{ label: 'Publish Ride', to: '/publish-ride' }}
      >
        {content}
      </AppLayout>
    );
  }

  return <PublicLayout>{content}</PublicLayout>;
}
