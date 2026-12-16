import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Car, Plus, X } from 'lucide-react';
import { api, getApiErrorMessage } from '../lib/api';
import { publishRideSchema } from '../shared/rules';
import { TRAVEL_PREFERENCES, type ApiResponse, type RideDTO, type VehicleDTO } from '../shared/types';
import { useToastStore } from '../store/toastStore';
import { AppLayout } from '../components/layout/AppLayout';

type PublishFormValues = {
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  availableSeats: number;
  pricePerSeat: number;
  vehicleId: string;
  stops: string[];
  description: string;
  preferences: string[];
};

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function PublishRidePage() {
  const { id: editRideId } = useParams<{ id?: string }>();
  const isEditMode = Boolean(editRideId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [stopInput, setStopInput] = useState('');
  const [stops, setStops] = useState<string[]>([]);
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>(['No smoking', 'AC']);
  const [serverError, setServerError] = useState<string | null>(null);
  const [prefilled, setPrefilled] = useState(false);

  const { data: vehicles = [], isLoading: vehiclesLoading } = useQuery({
    queryKey: ['my-vehicles'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ vehicles: VehicleDTO[] }>>('/vehicles/my-vehicles');
      return res.data.data.vehicles;
    },
  });

  const { data: editRideData, isLoading: editRideLoading } = useQuery({
    queryKey: ['ride-edit', editRideId],
    enabled: isEditMode,
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ ride: RideDTO }>>(`/rides/${editRideId}`);
      return res.data.data.ride;
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PublishFormValues>({
    resolver: zodResolver(publishRideSchema) as any,
    defaultValues: {
      origin: '',
      destination: '',
      departureDate: getTomorrowIso(),
      departureTime: '08:30',
      availableSeats: 3,
      pricePerSeat: 25,
      vehicleId: '',
      stops: [],
      description: '',
      preferences: ['No smoking', 'AC'],
    },
  });

  const selectedVehicleId = watch('vehicleId');
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  useEffect(() => {
    if (isEditMode && editRideData && !prefilled) {
      reset({
        origin: editRideData.origin,
        destination: editRideData.destination,
        departureDate: editRideData.departureDate,
        departureTime: editRideData.departureTime,
        availableSeats: editRideData.availableSeats,
        pricePerSeat: editRideData.pricePerSeat,
        vehicleId: editRideData.vehicleId,
        stops: editRideData.stops ?? [],
        description: editRideData.description ?? '',
        preferences: editRideData.preferences ?? [],
      });
      setStops(editRideData.stops ?? []);
      setSelectedPrefs(editRideData.preferences ?? []);
      setPrefilled(true);
      return;
    }

    if (!isEditMode && vehicles.length > 0 && !selectedVehicleId) {
      setValue('vehicleId', vehicles[0].id);
      setValue('availableSeats', Math.min(3, vehicles[0].totalSeats));
    }
  }, [isEditMode, editRideData, prefilled, vehicles, selectedVehicleId, reset, setValue]);

  const addStop = () => {
    const trimmed = stopInput.trim();
    if (!trimmed || stops.length >= 6) return;
    if (!stops.includes(trimmed)) {
      const next = [...stops, trimmed];
      setStops(next);
      setValue('stops', next);
    }
    setStopInput('');
  };

  const removeStop = (stop: string) => {
    const next = stops.filter((s) => s !== stop);
    setStops(next);
    setValue('stops', next);
  };

  const togglePref = (pref: string) => {
    const next = selectedPrefs.includes(pref)
      ? selectedPrefs.filter((p) => p !== pref)
      : [...selectedPrefs, pref];
    setSelectedPrefs(next);
    setValue('preferences', next);
  };

  const onSubmit = async (values: PublishFormValues) => {
    setServerError(null);
    try {
      if (isEditMode && editRideId) {
        await api.put(`/rides/${editRideId}`, {
          ...values,
          stops,
          preferences: selectedPrefs,
        });
        pushToast('success', 'Ride updated', 'Your ride details have been saved.');
        queryClient.invalidateQueries({ queryKey: ['ride-detail', editRideId] });
      } else {
        await api.post('/rides', {
          ...values,
          stops,
          preferences: selectedPrefs,
        });
        pushToast('success', 'Ride published', 'Your journey is now live in passenger search results.');
      }
      queryClient.invalidateQueries({ queryKey: ['my-rides'] });
      queryClient.invalidateQueries({ queryKey: ['rides-search'] });
      queryClient.invalidateQueries({ queryKey: ['featured-rides'] });
      queryClient.invalidateQueries({ queryKey: ['auth-me'] });
      navigate(isEditMode && editRideId ? `/rides/${editRideId}` : '/my-rides');
    } catch (error) {
      setServerError(getApiErrorMessage(error, isEditMode ? 'Could not update ride.' : 'Could not publish ride.'));
    }
  };

  return (
    <AppLayout
      title={isEditMode ? 'Edit Ride' : 'Publish a Ride'}
      subtitle={
        isEditMode
          ? 'Update route, schedule, remaining open seats, or fare.'
          : 'Offer empty seats on your upcoming intercity trip.'
      }
      primaryAction={{ label: 'My Rides', to: '/my-rides' }}
    >
      {vehiclesLoading || (isEditMode && editRideLoading) ? (
        <div className="h-64 rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] animate-pulse" />
      ) : vehicles.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-10 text-center max-w-xl mx-auto">
          <Car className="h-9 w-9 text-[#18A999] mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#102B3F] dark:text-white">
            Add a vehicle first
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
            Before publishing a ride, register your vehicle so passengers know the car model, color,
            and seating capacity.
          </p>
          <Link
            to="/vehicles"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] text-white font-semibold text-sm transition-colors"
          >
            Register a Vehicle
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="rounded-2xl bg-white dark:bg-[#112231] border border-slate-200 dark:border-[#1E3548] p-6 sm:p-8 max-w-3xl space-y-6"
        >
          {serverError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {serverError}
            </div>
          )}

          {/* Route */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pub-origin" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Starting location
              </label>
              <input
                id="pub-origin"
                type="text"
                {...register('origin')}
                placeholder="e.g., San Francisco"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
              {errors.origin && <p className="text-xs text-red-600 mt-1">{errors.origin.message}</p>}
            </div>

            <div>
              <label htmlFor="pub-destination" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Destination
              </label>
              <input
                id="pub-destination"
                type="text"
                {...register('destination')}
                placeholder="e.g., Los Angeles"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
              {errors.destination && <p className="text-xs text-red-600 mt-1">{errors.destination.message}</p>}
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pub-date" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Departure date
              </label>
              <input
                id="pub-date"
                type="date"
                min={getTodayIso()}
                {...register('departureDate')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
              {errors.departureDate && <p className="text-xs text-red-600 mt-1">{errors.departureDate.message}</p>}
            </div>

            <div>
              <label htmlFor="pub-time" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Departure time
              </label>
              <input
                id="pub-time"
                type="time"
                {...register('departureTime')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
              {errors.departureTime && <p className="text-xs text-red-600 mt-1">{errors.departureTime.message}</p>}
            </div>
          </div>

          {/* Vehicle, Seats, Fare */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pub-vehicle" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Vehicle
              </label>
              <select
                id="pub-vehicle"
                {...register('vehicleId')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.brand} {v.model} ({v.totalSeats} seats)
                  </option>
                ))}
              </select>
              {errors.vehicleId && <p className="text-xs text-red-600 mt-1">{errors.vehicleId.message}</p>}
            </div>

            <div>
              <label htmlFor="pub-seats" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Available seats {selectedVehicle ? `(max ${selectedVehicle.totalSeats})` : ''}
              </label>
              <input
                id="pub-seats"
                type="number"
                min={1}
                max={selectedVehicle?.totalSeats ?? 8}
                {...register('availableSeats', { valueAsNumber: true })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono tabular-nums text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
              {errors.availableSeats && (
                <p className="text-xs text-red-600 mt-1">{errors.availableSeats.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="pub-price" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
                Price per passenger ($)
              </label>
              <input
                id="pub-price"
                type="number"
                min={1}
                max={2000}
                {...register('pricePerSeat', { valueAsNumber: true })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm font-mono tabular-nums text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
              {errors.pricePerSeat && <p className="text-xs text-red-600 mt-1">{errors.pricePerSeat.message}</p>}
            </div>
          </div>

          {/* Optional Intermediate Stops */}
          <div>
            <label htmlFor="pub-stop" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
              Additional stops (optional)
            </label>
            <div className="flex gap-2">
              <input
                id="pub-stop"
                type="text"
                value={stopInput}
                onChange={(e) => setStopInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addStop();
                  }
                }}
                placeholder="Add city or highway stop..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
              />
              <button
                type="button"
                onClick={addStop}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1E3548] text-xs font-semibold text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636] cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Stop
              </button>
            </div>
            {stops.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {stops.map((stop) => (
                  <button
                    key={stop}
                    type="button"
                    onClick={() => removeStop(stop)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-xs font-medium text-[#102B3F] dark:text-slate-200 hover:border-red-400 cursor-pointer"
                  >
                    <span>{stop}</span>
                    <X className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Travel Preferences */}
          <div>
            <p className="text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-2">
              Travel preferences
            </p>
            <div className="flex flex-wrap gap-2">
              {TRAVEL_PREFERENCES.map((pref) => {
                const active = selectedPrefs.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => togglePref(pref)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#102B3F] text-white border-[#102B3F] dark:bg-[#18A999] dark:text-[#0B1620] dark:border-[#18A999]'
                        : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1E3548] hover:border-[#18A999]'
                    }`}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="pub-desc" className="block text-sm font-medium text-[#102B3F] dark:text-slate-200 mb-1.5">
              Trip notes & pickup details
            </label>
            <textarea
              id="pub-desc"
              rows={3}
              {...register('description')}
              placeholder="Share meeting point, trunk space, or planned coffee breaks..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] dark:bg-[#0B1620] border border-slate-200 dark:border-[#1E3548] text-sm text-[#102B3F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#18A999]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-[#1E3548]">
            <Link
              to="/my-rides"
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#102B3F] dark:hover:text-white"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#18A999] hover:bg-[#12897C] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Publishing...'
                : isEditMode
                  ? 'Save Ride Changes'
                  : 'Publish Ride'}
            </button>
          </div>
        </form>
      )}
    </AppLayout>
  );
}
