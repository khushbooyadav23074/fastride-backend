// backend/src/utils/fareCalculator.js

/**
 * Calculate ride fare based on distance, duration, and base rates.
 * @param {number} distanceKm - Ride distance in kilometers
 * @param {number} durationMin - Ride duration in minutes
 * @returns {number} - Calculated fare
 */
export function calculateFare(distanceKm, durationMin) {
  const baseFare = 50; // ₹50 base fare
  const perKmRate = 12; // ₹12 per km
  const perMinRate = 2; // ₹2 per minute

  // Example calculation
  const totalFare = baseFare + distanceKm * perKmRate + durationMin * perMinRate;

  // Round to nearest whole number
  return Math.round(totalFare);
}
