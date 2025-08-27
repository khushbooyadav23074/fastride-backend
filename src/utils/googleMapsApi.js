// backend/src/utils/googleMapsApi.js
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config(); // Load environment variables

const Maps_API_KEY = process.env.Maps_API_KEY;
const GOOGLE_DISTANCE_MATRIX_API_URL = 'https://maps.googleapis.com/maps/api/distancematrix/json';

/**
 * Fetches distance and duration between two locations using Google Distance Matrix API.
 * @param {string} origin - The starting point (address or lat,lng string).
 * @param {string} destination - The ending point (address or lat,lng string).
 * @returns {Promise<{distance: number|null, duration: number|null}>} Distance in meters, duration in seconds. Returns null if API call fails.
 */
const getDistanceMatrix = async (origin, destination) => {
    if (!Maps_API_KEY) {
        console.error('Google Maps API Key not configured. Please set Maps_API_KEY in your .env file.');
        return { distance: null, duration: null };
    }
    if (!origin || !destination) {
        console.error('Origin and destination are required for getDistanceMatrix.');
        return { distance: null, duration: null };
    }

    try {
        const response = await axios.get(GOOGLE_DISTANCE_MATRIX_API_URL, {
            params: {
                origins: origin,
                destinations: destination,
                key: Maps_API_KEY,
                units: 'metric' // Request results in metric units (meters, seconds)
            }
        });

        const data = response.data;

        if (data.status === 'OK' && data.rows.length > 0 && data.rows[0].elements.length > 0) {
            const element = data.rows[0].elements[0];

            if (element.status === 'OK') {
                const distance = element.distance.value; // distance in meters
                const duration = element.duration.value; // duration in seconds
                return { distance, duration };
            } else {
                console.error('Google Distance Matrix API element status not OK:', element.status, element.duration?.text, element.distance?.text);
                return { distance: null, duration: null };
            }
        } else {
            console.error('Google Distance Matrix API returned no valid data:', data.status, data.error_message);
            return { distance: null, duration: null };
        }
    } catch (error) {
        console.error('Error calling Google Distance Matrix API:', error.message);
        if (error.response) {
            console.error('API Response Data:', error.response.data);
            console.error('API Response Status:', error.response.status);
        }
        return { distance: null, duration: null };
    }
};

export {
    getDistanceMatrix
}; 