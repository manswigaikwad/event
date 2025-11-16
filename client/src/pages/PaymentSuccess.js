import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { CheckCircle } from 'lucide-react';

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

const PaymentSuccess = () => {
  const query = useQuery();
  const amountParam = query.get('amount');
  const bookingId = query.get('bookingId');

  // Pull fallback data from session storage
  let summary = null;
  try {
    const raw = sessionStorage.getItem('paymentSummary');
    if (raw) summary = JSON.parse(raw);
  } catch {}

  const amount = useMemo(() => {
    if (amountParam !== null && !Number.isNaN(Number(amountParam))) {
      return Number(amountParam);
    }
    if (summary?.total !== undefined) return Number(summary.total) || 0;
    return 0;
  }, [amountParam, summary]);

  const currencySymbol = '₹';
  const [history, setHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    // Fire a quick confetti burst
    const duration = 2 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#ffffff', '#10b981', '#34d399'],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#ffffff', '#10b981', '#34d399'],
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, []);

  // Save this payment to localStorage history and load existing history
  useEffect(() => {
    try {
      const now = new Date().toISOString();
      const raw = localStorage.getItem('paymentHistory');
      let existing = raw ? JSON.parse(raw) : [];
      // Seed with sample items if empty so the section shows example data
      if (!existing || existing.length === 0) {
        existing = [
          {
            id: 'SAMPLE-1001',
            date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
            amount: 49.99,
            currencySymbol,
            event: {
              id: 'sample-event-1',
              title: 'Startup Pitch Night',
              image: '/api/placeholder/64/64',
            },
            tickets: { count: 1, pricePerTicket: 49.99 },
          },
          {
            id: 'SAMPLE-1002',
            date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(),
            amount: 0,
            currencySymbol,
            event: {
              id: 'sample-event-2',
              title: 'Community Meetup',
              image: '/api/placeholder/64/64',
            },
            tickets: { count: 2, pricePerTicket: 0 },
          },
        ];
      }
      const newItem = {
        id: bookingId || `local-${Date.now()}`,
        date: now,
        amount,
        currencySymbol,
        status: 'confirmed',
        event: {
          id: summary?.eventId || undefined,
          title: summary?.eventTitle || 'Event',
          image: summary?.eventImage || '/api/placeholder/64/64',
          date: summary?.eventDate || null,
          venueName: summary?.venueName || null,
        },
        tickets: {
          count: summary?.count || 1,
          pricePerTicket: summary?.pricePerTicket ?? null,
        },
        receiptUrl: summary?.receiptUrl || null,
      };
      // Only add if not already present
      const merged = [newItem, ...existing.filter((x) => x.id !== newItem.id)].slice(0, 10);
      localStorage.setItem('paymentHistory', JSON.stringify(merged));
      setHistory(merged);
    } catch {
      setHistory([]);
    }
  }, [bookingId, amount, currencySymbol, summary]);

  const formatMoney = (val) => (val === 0 ? 'Free' : `${currencySymbol}${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  const formatDate = (iso) => {
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
  };

  return (
    <div className="min-h-screen flex items-start justify-center bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-10">
      <div className="w-full max-w-2xl text-white">
        <div className="mx-auto w-20 h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mb-6">
          <CheckCircle className="w-12 h-12 text-white" />
        </div>
        <h1 className="text-3xl font-bold mb-2 text-center">Payment successful!</h1>
        <p className="text-white/90 mb-6 text-center">Hooray! You have completed your payment.</p>

        {/* Event Banner */}
        <div className="max-w-2xl mx-auto mb-6">
          <img
            src={summary?.eventImage || '/api/placeholder/800/300'}
            alt={summary?.eventTitle || 'Event'}
            className="w-full h-44 md:h-56 object-cover rounded-xl shadow-sm"
          />
        </div>

        {/* Success Summary Card */}
        <div className="bg-white text-emerald-700 rounded-xl p-4 mb-6 max-w-xl mx-auto">
          <div className="text-sm font-medium opacity-70">AMOUNT PAID</div>
          <div className="text-2xl font-bold mt-1">{formatMoney(amount)}</div>
          {bookingId && (
            <div className="mt-2 text-emerald-600/80 text-sm">Booking ID: {bookingId}</div>
          )}
        </div>

        <div className="flex items-center justify-center space-x-3 mb-8">
          <Link to="/profile" className="btn btn-white">Go to Profile</Link>
          <Link to="/events" className="btn btn-ghost-white">Browse More Events</Link>
        </div>

        {/* Feedback */}
        <div className="bg-white/10 rounded-xl p-4 mb-8 max-w-xl mx-auto">
          <div className="text-white/90 mb-2">How was your payment experience?</div>
          <div className="flex items-center justify-center space-x-4">
            <button className="px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition">👍</button>
            <button className="px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition">👎</button>
          </div>
        </div>

        {/* Payment History Section */}
        <div className="bg-white rounded-2xl shadow-sm p-5 max-w-2xl mx-auto text-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Payment History</h2>
            <div className="flex items-center space-x-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border rounded-lg px-2 py-1 text-sm"
              >
                <option value="all">All Status</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
              <span className="text-sm text-gray-500">Last {history.length} payment{history.length !== 1 ? 's' : ''}</span>
            </div>
          </div>
          {history.length === 0 ? (
            <div className="text-gray-500 text-sm">No payments yet.</div>
          ) : (
            <ul className="divide-y divide-gray-200">
              {history
                .filter((item) => statusFilter === 'all' ? true : (item.status || 'confirmed').toLowerCase() === statusFilter)
                .map((item) => (
                <li key={item.id} className="py-4 flex items-center">
                  <img src={item.event?.image || '/api/placeholder/64/64'} alt={item.event?.title} className="w-12 h-12 rounded object-cover mr-4" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-gray-900 truncate">{item.event?.title || 'Event'}</div>
                      <div className="text-emerald-600 font-semibold ml-3 whitespace-nowrap">{formatMoney(item.amount)}</div>
                    </div>
                    <div className="mt-1 text-sm text-gray-600 flex items-center justify-between">
                      <span>{formatDate(item.date)}{item.event?.venueName ? ` • ${item.event.venueName}` : ''}</span>
                      <span className="ml-3 whitespace-nowrap">{item.tickets?.count || 1} ticket{(item.tickets?.count || 1) > 1 ? 's' : ''}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <div className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                        item.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                        item.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        item.status === 'cancelled' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                      }`}>{item.status || 'confirmed'}</div>
                      <div className="space-x-2">
                        {item.receiptUrl && (
                          <a href={item.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-700 hover:underline text-sm">View Receipt</a>
                        )}
                      </div>
                    </div>
                    {item.id && (
                      <div className="mt-1 text-xs text-gray-400 truncate">Booking ID: {item.id}</div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
