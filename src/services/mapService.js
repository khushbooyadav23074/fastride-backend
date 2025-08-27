// backend/src/services/mapService.js
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config(); // Load environment variables

const Maps_SERVER_API_KEY = process.env.Maps_SERVER_API_KEY;

/**
 * Calculates distance and duration between an origin and a destination using Google Distance Matrix API.
 * @param {string} origin - The starting point (address string or lat,lng).
 * @param {string} destination - The ending point (address string or lat,lng).
 * @returns {Promise<{distance: number|null, duration: number|null}>} Distance in meters, duration in seconds.
 */
export const getDistanceMatrix = async (origin, destination) => {
    if (!Maps_SERVER_API_KEY) {
        console.error('Maps_SERVER_API_KEY is not set in .env');
        return { distance: null, duration: null };
    }
    if (!origin || !destination) {
        console.error('Origin and destination are required for distance matrix calculation.');
        return { distance: null, duration: null };
    }

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(origin)}&destinations=${encodeURIComponent(destination)}&key=${Maps_SERVER_API_KEY}`;

    try {
        const response = await axios.get(url);
        const data = response.data;

        if (data.status === 'OK' && data.rows.length > 0 && data.rows[0].elements.length > 0) {
            const element = data.rows[0].elements[0];
            if (element.status === 'OK') {
                return {
                    distance: element.distance.value, // distance in meters
                    duration: element.duration.value   // duration in seconds
                };
            } else {
                console.error('Google Distance Matrix API element status:', element.status, element.fare);
                return { distance: null, duration: null };
            }
        } else {
            console.error('Google Distance Matrix API response status:', data.status, data.error_message);
            return { distance: null, duration: null };
        }
    } catch (error) {
        console.error('Error calling Google Distance Matrix API:', error.message);
        return { distance: null, duration: null };
    }
};

/**
 * Geocodes an address string to latitude and longitude using Google Geocoding API.
 * This might be useful if you only have an address string and need coordinates for MongoDB.
 * @param {string} address - The address string to geocode.
 * @returns {Promise<{lat: number|null, lng: number|null}>} Latitude and longitude.
 */
export const geocodeAddress = async (address) => {
    if (!Maps_SERVER_API_KEY) {
        console.error('Maps_SERVER_API_KEY is not set in .env');
        return { lat: null, lng: null };
    }
    if (!address) {
        console.error('Address is required for geocoding.');
        return { lat: null, lng: null };
    }

    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${Maps_SERVER_API_KEY}`;

    try {
        const response = await axios.get(url);
        const data = response.data;

        if (data.status === 'OK' && data.results.length > 0) {
            const location = data.results[0].geometry.location;
            return { lat: location.lat, lng: location.lng };
        } else {
            console.error('Google Geocoding API response status:', data.status, data.error_message);
            return { lat: null, lng: null };
        }
    } catch (error) {
        console.error('Error calling Google Geocoding API:', error.message);
        return { lat: null, lng: null };
    }
};