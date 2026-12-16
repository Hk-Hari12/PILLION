export type UserRole = 'PASSENGER' | 'DRIVER' | 'ADMIN';
export type VehicleType = 'SEDAN' | 'SUV' | 'HATCHBACK' | 'MPV' | 'CROSSOVER' | 'ELECTRIC';
export type RideStatus = 'ACTIVE' | 'FULL' | 'CANCELLED' | 'COMPLETED';
export type BookingStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
export type NotificationType =
  | 'BOOKING_REQUEST'
  | 'BOOKING_ACCEPTED'
  | 'BOOKING_REJECTED'
  | 'RIDE_CANCELLED'
  | 'RIDE_REMINDER';

export const VEHICLE_TYPES: { value: VehicleType; label: string }[] = [
  { value: 'SEDAN', label: 'Sedan' },
  { value: 'SUV', label: 'SUV' },
  { value: 'CROSSOVER', label: 'Crossover' },
  { value: 'HATCHBACK', label: 'Hatchback' },
  { value: 'MPV', label: 'MPV / Minivan' },
  { value: 'ELECTRIC', label: 'Electric Vehicle' },
];

export const TRAVEL_PREFERENCES: string[] = [
  'No smoking',
  'AC',
  'Luggage space',
  'Music friendly',
  'Quiet ride',
  'Pets welcome',
  'Coffee stops ok',
];

export interface UserDTO {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  profilePicture: string | null;
  bio: string;
  role: UserRole;
  isSuspended: boolean;
  averageRating: number;
  totalRatings: number;
  totalCompletedRides: number;
  createdAt: string;
}

export interface PublicUserDTO {
  id: string;
  fullName: string;
  profilePicture: string | null;
  bio: string;
  role: UserRole;
  averageRating: number;
  totalRatings: number;
  totalCompletedRides: number;
  createdAt: string;
  phone?: string; // Only exposed to confirmed booking counterparts
}

export interface VehicleDTO {
  id: string;
  ownerId: string;
  brand: string;
  model: string;
  registrationNumber?: string | null;
  vehicleType: VehicleType;
  color: string;
  totalSeats: number;
  createdAt: string;
}

export interface RideDTO {
  id: string;
  driverId: string;
  vehicleId: string;
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  availableSeats: number;
  totalOfferedSeats: number;
  pricePerSeat: number;
  stops: string[];
  description: string;
  preferences: string[];
  status: RideStatus;
  distanceKm: number;
  estimatedDurationMin: number;
  createdAt: string;
  driver: PublicUserDTO;
  vehicle: VehicleDTO;
  pendingRequestsCount?: number;
  acceptedSeatsCount?: number;
}

export interface BookingDTO {
  id: string;
  rideId: string;
  passengerId: string;
  seatsRequested: number;
  totalPrice: number;
  status: BookingStatus;
  note: string;
  createdAt: string;
  hasReview?: boolean;
  passenger?: PublicUserDTO & { email?: string; phone?: string };
  ride?: RideDTO;
}

export interface ReviewDTO {
  id: string;
  bookingId: string;
  rideId: string;
  reviewerId: string;
  driverId: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewer?: PublicUserDTO;
  driver?: PublicUserDTO;
  rideSummary?: {
    origin: string;
    destination: string;
    departureDate: string;
  };
}

export interface NotificationDTO {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedRideId: string | null;
  relatedBookingId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AdminDashboardDTO {
  stats: {
    totalUsers: number;
    totalDrivers: number;
    suspendedUsers: number;
    totalRides: number;
    activeRides: number;
    completedRides: number;
    totalBookings: number;
    acceptedBookings: number;
    pendingBookings: number;
    averageFare: number;
  };
  recentUsers: UserDTO[];
  recentRides: RideDTO[];
  recentBookings: BookingDTO[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
