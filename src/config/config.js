// backend/src/config/config.js
const config = {
    razorpay: {
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    },
    stripe: {
        secret_key: process.env.STRIPE_SECRET_KEY,
        publishable_key: process.env.STRIPE_PUBLISHable_KEY,
    },
    googleMaps: {
        api_key: process.env.GOOGLE_MAPS_SERVER_API_KEY,
    },
    jwtSecret: process.env.JWT_SECRET,
    email: {
        host: process.env.EMAIL_SERVICE_HOST,
        port: process.env.EMAIL_SERVICE_PORT,
        user: process.env.EMAIL_SERVICE_USER,
        pass: process.env.EMAIL_SERVICE_PASS,
    },
    // Add other configurations as needed
};

export default config;