import { z } from 'zod';
import type { BookingStatus, RideStatus } from './types.ts';

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
    phone: z
      .string()
      .trim()
      .min(7, 'Phone number must be at least 7 characters')
      .max(24, 'Phone number is too long')
      .regex(/^[+\d\s()-]+$/, 'Phone number contains invalid characters'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 characters')
    .max(24)
    .regex(/^[+\d\s()-]+$/, 'Phone number contains invalid characters'),
  bio: z.string().trim().max(400, 'Bio must be under 400 characters').default(''),
  profilePicture: z.string().trim().max(500).nullable().optional(),
});

export const vehicleSchema = z.object({
  brand: z.string().trim().min(2, 'Brand is required').max(50),
  model: z.string().trim().min(1, 'Model is required').max(50),
  registrationNumber: z
    .string()
    .trim()
    .min(4, 'Registration number must be at least 4 characters')
    .max(24)
    .transform((v) => v.toUpperCase()),
  vehicleType: z.enum(['SEDAN', 'SUV', 'HATCHBACK', 'MPV', 'CROSSOVER', 'ELECTRIC']),
  color: z.string().trim().min(2, 'Color is required').max(30),
  totalSeats: z.coerce.number().int().min(2, 'Minimum 2 seats').max(9, 'Maximum 9 seats'),
});

export const publishRideSchema = z.object({
  origin: z.string().trim().min(2, 'Starting location is required').max(100),
  destination: z.string().trim().min(2, 'Destination is required').max(100),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  departureTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:mm time format'),
  availableSeats: z.coerce.number().int().min(1, 'Offer at least 1 seat').max(8),
  pricePerSeat: z.coerce.number().int().min(1, 'Price must be at least $1').max(2000),
  vehicleId: z.string().uuid('Select a valid vehicle'),
  stops: z.array(z.string().trim().min(1).max(80)).max(6).default([]),
  description: z.string().trim().max(600).default(''),
  preferences: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
});

export const bookingRequestSchema = z.object({
  rideId: z.string().uuid('Invalid ride identifier'),
  seatsRequested: z.coerce.number().int().min(1, 'Select at least 1 seat').max(8),
  note: z.string().trim().max(300).default(''),
});

export const reviewSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  comment: z.string().trim().min(6, 'Please write at least 6 characters').max(500),
});

export interface RuleResult {
  valid: boolean;
  error?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | undefined | null): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/src/assets/images/') && !trimmed.includes('..')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function validateRideBusinessRules(params: {
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  availableSeats: number;
  vehicleTotalSeats: number;
  pricePerSeat: number;
  now?: Date;
}): RuleResult {
  if (params.origin.trim().toLowerCase() === params.destination.trim().toLowerCase()) {
    return { valid: false, error: 'Starting location and destination must be different.' };
  }

  const now = params.now ?? new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (params.departureDate < todayIso) {
    return { valid: false, error: 'Departure date cannot be in the past.' };
  }

  if (params.departureDate === todayIso) {
    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (params.departureTime <= nowTime) {
      return { valid: false, error: 'Departure time for today must be in the future.' };
    }
  }

  if (params.availableSeats < 1) {
    return { valid: false, error: 'You must offer at least 1 available seat.' };
  }

  if (params.availableSeats > params.vehicleTotalSeats) {
    return {
      valid: false,
      error: `Available seats (${params.availableSeats}) cannot exceed your vehicle's seating capacity (${params.vehicleTotalSeats}).`,
    };
  }

  if (params.pricePerSeat < 1) {
    return { valid: false, error: 'Price per passenger must be at least $1.' };
  }

  return { valid: true };
}

export function evaluateBookingRequest(params: {
  driverId: string;
  passengerId: string;
  rideStatus: RideStatus;
  availableSeats: number;
  seatsRequested: number;
  existingActiveBookingStatuses: BookingStatus[];
}): RuleResult {
  if (params.driverId === params.passengerId) {
    return { valid: false, error: 'You cannot book a seat on your own ride.' };
  }

  if (params.rideStatus !== 'ACTIVE') {
    return { valid: false, error: `This ride is currently ${params.rideStatus.toLowerCase()} and not accepting requests.` };
  }

  if (
    params.existingActiveBookingStatuses.includes('PENDING') ||
    params.existingActiveBookingStatuses.includes('ACCEPTED')
  ) {
    return { valid: false, error: 'You already have an active booking request for this ride.' };
  }

  if (params.seatsRequested < 1) {
    return { valid: false, error: 'Please request at least 1 seat.' };
  }

  if (params.seatsRequested > params.availableSeats) {
    return {
      valid: false,
      error: `Only ${params.availableSeats} seat${params.availableSeats === 1 ? '' : 's'} remaining on this ride.`,
    };
  }

  return { valid: true };
}

export function applyBookingAcceptance(params: {
  rideStatus: RideStatus;
  availableSeats: number;
  bookingStatus: BookingStatus;
  seatsRequested: number;
}): { valid: boolean; error?: string; nextAvailableSeats?: number; nextRideStatus?: RideStatus } {
  if (params.bookingStatus !== 'PENDING') {
    return { valid: false, error: 'Only pending booking requests can be accepted.' };
  }
  if (params.rideStatus !== 'ACTIVE') {
    return { valid: false, error: 'Cannot accept bookings for a ride that is not active.' };
  }
  if (params.seatsRequested > params.availableSeats) {
    return { valid: false, error: 'Not enough seats remaining to accept this request.' };
  }

  const nextAvailableSeats = params.availableSeats - params.seatsRequested;
  const nextRideStatus: RideStatus = nextAvailableSeats === 0 ? 'FULL' : 'ACTIVE';
  return { valid: true, nextAvailableSeats, nextRideStatus };
}

export function applyBookingCancellation(params: {
  rideStatus: RideStatus;
  availableSeats: number;
  totalOfferedSeats: number;
  bookingStatus: BookingStatus;
  seatsRequested: number;
}): { valid: boolean; error?: string; nextAvailableSeats?: number; nextRideStatus?: RideStatus } {
  if (params.bookingStatus === 'CANCELLED' || params.bookingStatus === 'REJECTED') {
    return { valid: false, error: 'This booking is already closed.' };
  }
  if (params.rideStatus === 'COMPLETED') {
    return { valid: false, error: 'Completed journeys cannot be cancelled.' };
  }

  if (params.bookingStatus === 'ACCEPTED' && (params.rideStatus === 'ACTIVE' || params.rideStatus === 'FULL')) {
    const restored = Math.min(params.totalOfferedSeats, params.availableSeats + params.seatsRequested);
    const nextRideStatus: RideStatus = restored > 0 ? 'ACTIVE' : params.rideStatus;
    return { valid: true, nextAvailableSeats: restored, nextRideStatus };
  }

  return {
    valid: true,
    nextAvailableSeats: params.availableSeats,
    nextRideStatus: params.rideStatus,
  };
}

export function evaluateReviewEligibility(params: {
  bookingPassengerId: string;
  callerUserId: string;
  bookingStatus: BookingStatus;
  rideStatus: RideStatus;
  hasExistingReview: boolean;
}): RuleResult {
  if (params.bookingPassengerId !== params.callerUserId) {
    return { valid: false, error: 'You can only review rides you booked.' };
  }
  if (params.bookingStatus !== 'ACCEPTED') {
    return { valid: false, error: 'Only confirmed bookings can be reviewed.' };
  }
  if (params.rideStatus !== 'COMPLETED') {
    return { valid: false, error: 'Reviews can be submitted after the journey is completed.' };
  }
  if (params.hasExistingReview) {
    return { valid: false, error: 'You have already submitted a review for this booking.' };
  }
  return { valid: true };
}

export function calculateUpdatedRating(params: {
  currentAverage: number;
  currentCount: number;
  newRating: number;
}): { averageRating: number; totalRatings: number } {
  const totalRatings = params.currentCount + 1;
  const sum = params.currentAverage * params.currentCount + params.newRating;
  const averageRating = Math.round((sum / totalRatings) * 100) / 100;
  return { averageRating, totalRatings };
}

export function matchesDepartureWindow(
  departureTime: string,
  window: 'all' | 'morning' | 'afternoon' | 'evening' | undefined,
): boolean {
  if (!window || window === 'all') return true;
  const hour = Number(departureTime.split(':')[0]);
  if (Number.isNaN(hour)) return true;
  if (window === 'morning') return hour < 12;
  if (window === 'afternoon') return hour >= 12 && hour < 17;
  if (window === 'evening') return hour >= 17;
  return true;
}

export function estimateRouteMetrics(origin: string, destination: string): { distanceKm: number; estimatedDurationMin: number } {
  const key = `${origin.trim().toLowerCase()}-${destination.trim().toLowerCase()}`;
  const known: Record<string, { distanceKm: number; estimatedDurationMin: number }> = {
    'san francisco-lake tahoe': { distanceKm: 318, estimatedDurationMin: 225 },
    'seattle-portland': { distanceKm: 280, estimatedDurationMin: 185 },
    'austin-san antonio': { distanceKm: 129, estimatedDurationMin: 95 },
    'san francisco-monterey': { distanceKm: 192, estimatedDurationMin: 145 },
    'portland-bend': { distanceKm: 262, estimatedDurationMin: 195 },
    'austin-dallas': { distanceKm: 314, estimatedDurationMin: 195 },
    'los angeles-san diego': { distanceKm: 194, estimatedDurationMin: 130 },
    'new york-boston': { distanceKm: 346, estimatedDurationMin: 240 },
    'bengaluru-mysuru': { distanceKm: 145, estimatedDurationMin: 135 },
    'mumbai-pune': { distanceKm: 149, estimatedDurationMin: 170 },
  };
  if (known[key]) return known[key];
  // Deterministic fallback based on route string hash
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 350;
  }
  const distanceKm = 90 + hash;
  const estimatedDurationMin = Math.round((distanceKm / 82) * 60);
  return { distanceKm, estimatedDurationMin };
}
