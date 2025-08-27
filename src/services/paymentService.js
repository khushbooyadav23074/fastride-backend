// backend/src/services/paymentService.js
import Razorpay from 'razorpay';
import Stripe from 'stripe';
import config from '../config/config.js';

// Initialize Razorpay instance
const razorpayInstance = new Razorpay({
  key_id: config.razorpay.key_id,
  key_secret: config.razorpay.key_secret,
});

// Initialize Stripe instance
const stripeInstance = new Stripe(config.stripe.secret_key);

/**
 * Creates a Razorpay order.
 * @param {number} amount - Amount in smallest currency unit (e.g., paisa for INR).
 * @param {string} currency - Currency code (e.g., 'INR').
 * @param {string} receiptId - Unique receipt ID for the order.
 * @returns {Promise<Object>} - Razorpay order object.
 */
const createRazorpayOrder = async (amount, currency = 'INR', receiptId) => {
  try {
    const options = {
      amount: amount, // amount in paisa
      currency: currency,
      receipt: receiptId,
      payment_capture: 1, // Auto capture payment
    };
    const order = await razorpayInstance.orders.create(options);
    return order;
  } catch (error) {
    console.error('Error creating Razorpay order:', error.message);
    throw new Error('Failed to create payment order with Razorpay.');
  }
};

/**
 * Creates a Stripe Payment Intent.
 * @param {number} amount - Amount in smallest currency unit (e.g., cents for USD).
 * @param {string} currency - Currency code (e.g., 'usd').
 * @param {string} paymentMethodId - ID of the payment method (e.g., card ID).
 * @returns {Promise<Object>} - Stripe Payment Intent object.
 */
const createStripePaymentIntent = async (amount, currency = 'usd', paymentMethodId) => {
    try {
        const paymentIntent = await stripeInstance.paymentIntents.create({
            amount: amount, // amount in cents
            currency: currency,
            payment_method: paymentMethodId,
            confirm: true, // Confirm the payment immediately
            // You might need to add return_url for 3D Secure or other flows
        });
        return paymentIntent;
    } catch (error) {
        console.error('Error creating Stripe Payment Intent:', error.message);
        throw new Error('Failed to process payment with Stripe.');
    }
};

// You would also need functions to verify payment status, handle webhooks, etc.

export {
  createRazorpayOrder,
  createStripePaymentIntent,
  // Add other payment-related functions here
};