// backend/src/utils/bookingUtils.js

/**
 * Generates a unique booking ID.
 * @param {string} prefix - A prefix for the booking ID (e.g., 'RIDE', 'TOUR').
 * @returns {string} A unique booking ID.
 */
const generateBookingId = (prefix = 'BOOK') => {
    const timestamp = Date.now().toString(36); // Base36 timestamp
    const randomString = Math.random().toString(36).substring(2, 8).toUpperCase(); // Random alpha-numeric string
    return `${prefix}-${timestamp}-${randomString}`;
};

export {
    generateBookingId
};