import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBookingAcceptance,
  applyBookingCancellation,
  calculateUpdatedRating,
  evaluateBookingRequest,
  evaluateReviewEligibility,
  matchesDepartureWindow,
  sanitizeImageUrl,
  validateRideBusinessRules,
} from './rules';

test('validateRideBusinessRules rejects past departure dates', () => {
  const res = validateRideBusinessRules({
    origin: 'Seattle',
    destination: 'Portland',
    departureDate: '2026-12-01',
    departureTime: '09:00',
    availableSeats: 2,
    vehicleTotalSeats: 5,
    pricePerSeat: 25,
    now: new Date('2026-12-06T12:00:00'),
  });
  assert.equal(res.valid, false);
  assert.match(res.error ?? '', /past/i);
});

test('validateRideBusinessRules rejects seats exceeding vehicle capacity', () => {
  const res = validateRideBusinessRules({
    origin: 'Seattle',
    destination: 'Portland',
    departureDate: '2026-12-12',
    departureTime: '09:00',
    availableSeats: 6,
    vehicleTotalSeats: 5,
    pricePerSeat: 25,
    now: new Date('2026-12-06T12:00:00'),
  });
  assert.equal(res.valid, false);
  assert.match(res.error ?? '', /capacity/i);
});

test('validateRideBusinessRules accepts valid future ride', () => {
  const res = validateRideBusinessRules({
    origin: 'San Francisco',
    destination: 'Lake Tahoe',
    departureDate: '2026-12-15',
    departureTime: '08:00',
    availableSeats: 3,
    vehicleTotalSeats: 5,
    pricePerSeat: 38,
    now: new Date('2026-12-06T12:00:00'),
  });
  assert.equal(res.valid, true);
});

test('evaluateBookingRequest prevents self-booking, double booking, and overbooking', () => {
  assert.equal(
    evaluateBookingRequest({
      driverId: 'u1',
      passengerId: 'u1',
      rideStatus: 'ACTIVE',
      availableSeats: 3,
      seatsRequested: 1,
      existingActiveBookingStatuses: [],
    }).valid,
    false,
  );

  assert.equal(
    evaluateBookingRequest({
      driverId: 'u1',
      passengerId: 'u2',
      rideStatus: 'ACTIVE',
      availableSeats: 3,
      seatsRequested: 1,
      existingActiveBookingStatuses: ['PENDING'],
    }).valid,
    false,
  );

  assert.equal(
    evaluateBookingRequest({
      driverId: 'u1',
      passengerId: 'u2',
      rideStatus: 'ACTIVE',
      availableSeats: 2,
      seatsRequested: 3,
      existingActiveBookingStatuses: [],
    }).valid,
    false,
  );

  assert.equal(
    evaluateBookingRequest({
      driverId: 'u1',
      passengerId: 'u2',
      rideStatus: 'ACTIVE',
      availableSeats: 2,
      seatsRequested: 2,
      existingActiveBookingStatuses: ['CANCELLED'],
    }).valid,
    true,
  );
});

test('applyBookingAcceptance deducts seats and flips ride status to FULL at 0 seats', () => {
  const res = applyBookingAcceptance({
    rideStatus: 'ACTIVE',
    availableSeats: 2,
    bookingStatus: 'PENDING',
    seatsRequested: 2,
  });
  assert.equal(res.valid, true);
  assert.equal(res.nextAvailableSeats, 0);
  assert.equal(res.nextRideStatus, 'FULL');
});

test('applyBookingCancellation restores seats and reopens FULL ride for accepted booking', () => {
  const res = applyBookingCancellation({
    rideStatus: 'FULL',
    availableSeats: 0,
    totalOfferedSeats: 3,
    bookingStatus: 'ACCEPTED',
    seatsRequested: 2,
  });
  assert.equal(res.valid, true);
  assert.equal(res.nextAvailableSeats, 2);
  assert.equal(res.nextRideStatus, 'ACTIVE');

  const pendingCancel = applyBookingCancellation({
    rideStatus: 'ACTIVE',
    availableSeats: 2,
    totalOfferedSeats: 3,
    bookingStatus: 'PENDING',
    seatsRequested: 1,
  });
  assert.equal(pendingCancel.valid, true);
  assert.equal(pendingCancel.nextAvailableSeats, 2);
});

test('evaluateReviewEligibility enforces completed journey and prevents duplicates', () => {
  assert.equal(
    evaluateReviewEligibility({
      bookingPassengerId: 'p1',
      callerUserId: 'p1',
      bookingStatus: 'ACCEPTED',
      rideStatus: 'ACTIVE',
      hasExistingReview: false,
    }).valid,
    false,
  );

  assert.equal(
    evaluateReviewEligibility({
      bookingPassengerId: 'p1',
      callerUserId: 'p1',
      bookingStatus: 'ACCEPTED',
      rideStatus: 'COMPLETED',
      hasExistingReview: true,
    }).valid,
    false,
  );

  assert.equal(
    evaluateReviewEligibility({
      bookingPassengerId: 'p1',
      callerUserId: 'p1',
      bookingStatus: 'ACCEPTED',
      rideStatus: 'COMPLETED',
      hasExistingReview: false,
    }).valid,
    true,
  );
});

test('calculateUpdatedRating computes accurate weighted average', () => {
  const res = calculateUpdatedRating({
    currentAverage: 4.5,
    currentCount: 2,
    newRating: 5,
  });
  assert.equal(res.totalRatings, 3);
  assert.equal(res.averageRating, 4.67);
});

test('matchesDepartureWindow classifies morning, afternoon, evening correctly', () => {
  assert.equal(matchesDepartureWindow('08:30', 'morning'), true);
  assert.equal(matchesDepartureWindow('14:15', 'afternoon'), true);
  assert.equal(matchesDepartureWindow('18:45', 'evening'), true);
  assert.equal(matchesDepartureWindow('08:30', 'evening'), false);
});

test('sanitizeImageUrl blocks javascript and data URLs', () => {
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeImageUrl('data:image/svg+xml,<svg/>'), null);
  assert.equal(
    sanitizeImageUrl('/src/assets/images/avatar_driver_arjun_1796629065470.jpg'),
    '/src/assets/images/avatar_driver_arjun_1796629065470.jpg',
  );
  assert.equal(sanitizeImageUrl('https://example.com/photo.jpg'), 'https://example.com/photo.jpg');
});
