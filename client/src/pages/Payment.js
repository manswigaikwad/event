import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useStripe, useElements, CardElement } from '@stripe/react-stripe-js';
import toast from 'react-hot-toast';
import { confirmPaymentOnServer } from '../services/paymentsService';

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      color: '#32325d',
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSmoothing: 'antialiased',
      fontSize: '16px',
      '::placeholder': { color: '#a0aec0' },
    },
    invalid: {
      color: '#fa755a',
      iconColor: '#fa755a',
    },
  },
};

const Payment = () => {
  const { bookingId } = useParams();
  const [params] = useSearchParams();
  const clientSecret = params.get('client_secret');
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const [processing, setProcessing] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState('');
  const [summary, setSummary] = useState(null);
  const successDeepLink = useMemo(() => {
    const search = new URLSearchParams();
    const amount = summary?.total;
    if (amount !== undefined) search.set('amount', String(amount));
    if (bookingId) search.set('bookingId', bookingId);
    return `${window.location.origin}/payment/success?${search.toString()}`;
  }, [summary, bookingId]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('paymentSummary');
      if (raw) setSummary(JSON.parse(raw));
    } catch (e) {}
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    if (!clientSecret) {
      toast.error('Missing client secret');
      return;
    }

    setProcessing(true);
    try {
      const cardElement = elements.getElement(CardElement);
      const { paymentIntent, error } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: cardElement },
      });

      if (error) {
        toast.error(error.message || 'Payment failed');
        setProcessing(false);
        return;
      }

      if (paymentIntent && paymentIntent.status === 'succeeded') {
        const data = await confirmPaymentOnServer({ paymentIntentId: paymentIntent.id });
        const bookingIdFromServer = data?.booking?._id || data?.booking?.id;
        setSucceeded(true);
        setReceiptUrl(data?.booking?.receiptUrl || '');
        toast.success('Payment successful');

        // Navigate to success screen styled confirmation
        const paidAmount = summary?.total ?? (paymentIntent.amount ? paymentIntent.amount / 100 : undefined);
        // Persist receiptUrl for PaymentSuccess history enrichment
        try {
          const raw = sessionStorage.getItem('paymentSummary');
          const parsed = raw ? JSON.parse(raw) : {};
          sessionStorage.setItem('paymentSummary', JSON.stringify({ ...parsed, receiptUrl: data?.booking?.receiptUrl || '' }));
        } catch {}
        const search = new URLSearchParams();
        if (paidAmount !== undefined) search.set('amount', String(paidAmount));
        if (bookingIdFromServer) search.set('bookingId', bookingIdFromServer);
        navigate(`/payment/success?${search.toString()}`);
      } else {
        toast.error('Payment not completed');
      }
    } catch (err) {
      toast.error(err.message || 'Payment error');
    } finally {
      setProcessing(false);
    }
  };

  const formatINR = (val) => (Number(val) === 0 ? 'Free' : `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

  const renderSummary = () => {
    if (!summary) return null;
    return (
      <div className="card p-4 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Order Summary</h3>
        <div className="flex items-center space-x-3">
          {summary.eventImage && (
            <img src={summary.eventImage} alt={summary.eventTitle} className="w-16 h-16 rounded object-cover" />
          )}
          <div className="flex-1">
            <div className="font-medium">{summary.eventTitle}</div>
            <div className="text-sm text-gray-600">Tickets: {summary.count}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-600">Price per ticket</div>
            <div className="text-lg font-semibold">{summary.pricePerTicket === 0 ? 'Free' : formatINR(summary.pricePerTicket)}</div>
          </div>
        </div>
        <div className="border-t mt-4 pt-3 flex items-center justify-between">
          <span className="font-medium">Total</span>
          <span className="text-lg font-semibold">{summary.total === 0 ? 'Free' : formatINR(summary.total)}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-lg mx-auto px-4">
        <div className="card p-6">
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">Complete Payment</h1>
          <p className="text-gray-600 mb-6">Booking ID: {bookingId}</p>

          {summary?.eventImage && (
            <div className="mb-4">
              <img
                src={summary.eventImage || '/api/placeholder/800/300'}
                alt={summary.eventTitle || 'Event'}
                className="w-full h-48 object-cover rounded-xl shadow-sm"
              />
            </div>
          )}

          {renderSummary()}

          {!clientSecret && !succeeded && (
            <div className="p-4 bg-yellow-50 text-yellow-800 rounded-lg mb-4">
              Missing client secret. Please return to the booking page and try again.
            </div>
          )}

          {succeeded ? (
            <div className="space-y-4">
              <div className="p-4 bg-green-50 text-green-800 rounded-lg">
                Your payment was successful and your booking is confirmed.
              </div>
              {receiptUrl && (
                <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline">View Receipt</a>
              )}
              <div className="flex space-x-3">
                <Link to="/payment/success" className="btn btn-primary">View Success Screen</Link>
                <Link to="/events" className="btn btn-ghost">Browse More Events</Link>
              </div>
            </div>
          ) : (
            <>
              {/* QR Pay (Demo) */}
              <div className="card p-4 mb-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Scan to Pay (Demo)</h3>
                <p className="text-sm text-gray-600 mb-3">Scan this QR with your phone to open the success page. This is a demo flow for showcasing QR-based completion.</p>
                <div className="flex items-center space-x-4">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(successDeepLink)}`}
                    alt="QR to complete payment"
                    className="w-40 h-40 border rounded"
                  />
                  <div className="text-sm text-gray-700 break-all">
                    <div className="mb-2">Or open on this device:</div>
                    <a className="text-primary-600 underline" href={successDeepLink}>
                      {successDeepLink}
                    </a>
                  </div>
                </div>
              </div>

              {!elements ? (
                <div className="space-y-4">
                  <div className="p-4 bg-yellow-50 text-yellow-800 rounded-lg">
                    Stripe is not configured. Please set the <code>REACT_APP_STRIPE_PUBLISHABLE_KEY</code> in your environment and reload the app.
                  </div>
                  <button type="button" className="btn btn-ghost w-full" onClick={() => navigate(-1)}>
                    Go Back
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="border rounded-lg p-3">
                    <CardElement options={CARD_ELEMENT_OPTIONS} />
                  </div>
                  <button type="submit" className="btn btn-primary w-full" disabled={!stripe || processing || !clientSecret}>
                    {processing ? 'Processing...' : 'Pay Now'}
                  </button>
                  {!clientSecret && (
                    <button type="button" className="btn btn-ghost w-full" onClick={() => navigate(-1)}>
                      Go Back
                    </button>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Payment;
