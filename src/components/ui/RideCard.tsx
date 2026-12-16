import { Link } from 'react-router-dom';
import { ArrowRight, Car, Star, Users } from 'lucide-react';
import type { RideDTO } from '../../shared/types';
import { Avatar } from './Avatar';
import { StatusText } from './StatusText';

interface RideCardProps {
  ride: RideDTO;
  showStatus?: boolean;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function RideCard({ ride, showStatus = false }: RideCardProps) {
  return (
    <Link
      to={`/rides/${ride.id}`}
      className="group block rounded-2xl bg-white dark:bg-[#112231] border border-slate-200/90 dark:border-[#1E3548] hover:border-[#18A999] dark:hover:border-[#18A999] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18A999]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          {/* Route timeline */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span className="font-mono tabular-nums font-medium text-[#102B3F] dark:text-slate-200">
                {formatShortDate(ride.departureDate)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-medium text-[#102B3F] dark:text-slate-200">
                {ride.departureTime}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatDuration(ride.estimatedDurationMin)}</span>
              {showStatus && (
                <>
                  <span aria-hidden="true">·</span>
                  <StatusText status={ride.status} />
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-lg sm:text-xl font-bold text-[#102B3F] dark:text-white tracking-tight group-hover:text-[#18A999] transition-colors">
                {ride.origin}
              </h3>
              <ArrowRight className="h-4 w-4 text-[#18A999] shrink-0" aria-hidden="true" />
              <h3 className="text-lg sm:text-xl font-bold text-[#102B3F] dark:text-white tracking-tight group-hover:text-[#18A999] transition-colors">
                {ride.destination}
              </h3>
            </div>

            {ride.stops.length > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">
                Via {ride.stops.join(' · ')}
              </p>
            )}
          </div>

          {/* Fare & seat column */}
          <div className="flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-start gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-[#1E3548]">
            <div className="font-mono tabular-nums text-2xl font-bold text-[#102B3F] dark:text-white leading-none">
              ${ride.pricePerSeat}
              <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400 ml-1">
                / seat
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#12897C] dark:text-[#4AD7C8] tabular-nums mt-1">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {ride.availableSeats} {ride.availableSeats === 1 ? 'seat' : 'seats'} left
              </span>
            </div>
          </div>
        </div>

        {/* Hairline divider + Driver & Vehicle row */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1E3548] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={ride.driver.fullName} src={ride.driver.profilePicture} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#102B3F] dark:text-white truncate">
                {ride.driver.fullName}
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium text-[#102B3F] dark:text-slate-200 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#F4B942] text-[#F4B942]" aria-hidden="true" />
                  {ride.driver.totalRatings > 0 ? ride.driver.averageRating.toFixed(1) : 'New'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {ride.driver.totalCompletedRides} trips
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Car className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {ride.vehicle.brand} {ride.vehicle.model} · {ride.vehicle.color}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
