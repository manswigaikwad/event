import api from '../lib/api';

// Create a payment intent for an event booking
export const createPaymentIntent = async ({ eventId, attendees }) => {
  const res = await api.post('/payments/create-intent', { eventId, attendees });
  return res.data; // expected { clientSecret, bookingId, booking, success }
};

// Confirm a payment after Stripe succeeds to finalize the booking and generate receipt
export const confirmPaymentOnServer = async ({ paymentIntentId }) => {
  const res = await api.post('/payments/confirm', { paymentIntentId });
  return res.data; // expected { booking }
};
