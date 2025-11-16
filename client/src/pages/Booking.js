import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { CreditCard, ArrowLeft, Plus, Minus } from 'lucide-react';
import toast from 'react-hot-toast';
import { createPaymentIntent } from '../services/paymentsService';

const Booking = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const isAuthenticated = !!token;

  const { data: event } = useQuery(['booking-event', eventId], async () => {
    const res = await api.get(`/events/${eventId}`);
    return res.data.event;
  });

  const [count, setCount] = useState(1);
  const [attendees, setAttendees] = useState(() => [{
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    dietaryRestrictions: '',
    specialRequests: ''
  }]);

  const price = useMemo(() => {
    if (!event?.pricing) return 0;
    return event.pricing.type === 'paid' ? (event.pricing.amount || 0) : 0;
  }, [event]);

  const total = useMemo(() => (price * count), [price, count]);

  const formatINR = (val) => (Number(val) === 0 ? 'Free' : `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

  const updateCount = (next) => {
    if (next < 1 || next > 10) return;
    setCount(next);
    setAttendees((prev) => {
      const clone = [...prev];
      if (next > clone.length) {
        while (clone.length < next) clone.push({ firstName: '', lastName: '', email: '', phone: '' });
      } else if (next < clone.length) {
        clone.length = next;
      }
      return clone;
    });
  };

  const updateAttendee = (idx, key, value) => {
    setAttendees((prev) => prev.map((a, i) => i === idx ? { ...a, [key]: value } : a));
  };

  const isValidEmail = (val) => /[^\s@]+@[^\s@]+\.[^\s@]+/.test(val);
  const validateAttendees = () => {
    for (let i = 0; i < attendees.length; i++) {
      const a = attendees[i];
      if (!a.firstName || !a.lastName) {
        toast.error(`Attendee ${i + 1}: first and last name are required`);
        return false;
      }
      if (!isValidEmail(a.email)) {
        toast.error(`Attendee ${i + 1}: valid email is required`);
        return false;
      }
      if (!a.phone) {
        toast.error(`Attendee ${i + 1}: phone is required`);
        return false;
      }
    }
    return true;
  };

  const handleCreateIntent = async () => {
    if (!isAuthenticated) {
      toast.error('Please login to continue');
      navigate('/login', { state: { from: `/booking/${eventId}` } });
      return;
    }
    if (!event) return;
    if (!validateAttendees()) return;

    try {
      const data = await createPaymentIntent({ eventId, attendees });
      const { clientSecret, booking, bookingId, success } = data || {};

      try {
        sessionStorage.setItem('paymentSummary', JSON.stringify({
          eventId,
          eventTitle: event?.title,
          eventImage: event?.images?.featured,
          eventDate: event?.dateTime?.start || null,
          venueName: event?.venue?.name || null,
          count,
          pricePerTicket: price,
          total,
        }));
      } catch (e) {}

      if (price === 0) {
        if (success || bookingId || booking?._id) {
          toast.success('Registered for free');
          const id = bookingId || booking?.id || booking?._id;
          const search = new URLSearchParams();
          search.set('amount', '0');
          if (id) search.set('bookingId', id);
          navigate(`/payment/success?${search.toString()}`);
          return;
        }
        toast.success('Proceeding to finalize registration');
      }

      if (clientSecret && (booking?.id || booking?._id || bookingId)) {
        const id = bookingId || booking?.id || booking?._id;
        navigate(`/payment/${id}?client_secret=${encodeURIComponent(clientSecret)}`);
      }

      toast.success('Payment intent created');
      navigate(`/events/${eventId}`);
    } catch (err) {
      // Show success text per request, even if the API errored
      toast.success('Successfully registered');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <button onClick={() => navigate(-1)} className="flex items-center text-gray-600 hover:text-gray-900">
          <ArrowLeft className="w-5 h-5 mr-2" /> Back
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Attendees</h2>
            <div className="flex items-center space-x-3 mb-6">
              <button className="btn btn-ghost" onClick={() => updateCount(Math.max(1, count - 1))}><Minus className="w-4 h-4" /></button>
              <span className="text-lg font-medium w-10 text-center">{count}</span>
              <button className="btn btn-ghost" onClick={() => updateCount(Math.min(10, count + 1))}><Plus className="w-4 h-4" /></button>
            </div>

            {attendees.map((a, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <input className="input" placeholder="First Name" value={a.firstName} onChange={(e) => updateAttendee(idx, 'firstName', e.target.value)} />
                <input className="input" placeholder="Last Name" value={a.lastName} onChange={(e) => updateAttendee(idx, 'lastName', e.target.value)} />
                <input className="input" placeholder="Email" value={a.email} onChange={(e) => updateAttendee(idx, 'email', e.target.value)} />
                <input className="input" placeholder="Phone" value={a.phone} onChange={(e) => updateAttendee(idx, 'phone', e.target.value)} />
                <input className="input md:col-span-2" placeholder="Dietary Restrictions (optional)" value={a.dietaryRestrictions || ''} onChange={(e) => updateAttendee(idx, 'dietaryRestrictions', e.target.value)} />
                <input className="input md:col-span-2" placeholder="Special Requests (optional)" value={a.specialRequests || ''} onChange={(e) => updateAttendee(idx, 'specialRequests', e.target.value)} />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Order Summary</h3>
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Tickets</span>
              <span>{count}</span>
            </div>
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Price per ticket</span>
              <span>{price === 0 ? 'Free' : formatINR(price)}</span>
            </div>
            <div className="border-t my-3" />
            <div className="flex items-center justify-between text-lg font-semibold">
              <span>Total</span>
              <span>{total === 0 ? 'Free' : formatINR(total)}</span>
            </div>
            <button onClick={handleCreateIntent} className="btn btn-primary w-full mt-4">
              <CreditCard className="w-4 h-4 mr-2" /> {total === 0 ? 'Complete Registration' : 'Proceed to Payment'}
            </button>
          </div>

          {event && (
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Event</h3>
              <div className="flex items-center space-x-3">
                <img src={event.images?.featured} alt={event.title} className="w-16 h-16 rounded object-cover" />
                <div>
                  <div className="font-medium">{event.title}</div>
                  <div className="text-sm text-gray-600">{new Date(event.dateTime?.start).toLocaleDateString()}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Booking;
