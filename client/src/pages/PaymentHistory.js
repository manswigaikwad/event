import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from 'react-query';
import { Download, ExternalLink, Calendar, MapPin, Search, Filter, Mail, RotateCcw } from 'lucide-react';
import api from '../lib/api';
import jsPDF from 'jspdf';

const formatMoney = (val) => (Number(val) === 0 ? 'Free' : `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const formatDate = (iso) => {
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
};
const toCSV = (rows) => {
  const header = ['BookingID','Event','Amount (₹)','Tickets','Status','Date'];
  const body = rows.map(b => [
    b.bookingId || b._id || '',
    (b.event?.title || '').replace(/,/g,' '),
    Number(b.totalAmount || 0) === 0 ? 'Free' : `₹${Number(b.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    (b.attendees?.length || 0),
    b.bookingStatus || '',
    b.createdAt || b.confirmationDate || ''
  ]);
  const csv = [header, ...body].map(r => r.join(',')).join('\n');
  return csv;
};

const PaymentHistory = () => {
  const { data, isLoading } = useQuery(['payments-history'], async () => {
    const res = await api.get('/payments/history');
    return res.data.bookings || [];
  }, { staleTime: 60_000 });

  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Normalize local history item into booking-like row
  const mapLocalToBooking = (item) => ({
    _id: item.id,
    bookingId: item.id,
    totalAmount: item.amount,
    attendees: Array.from({ length: item?.tickets?.count || 1 }),
    bookingStatus: item.status || 'confirmed',
    receiptUrl: item.receiptUrl || null,
    paymentMethod: item.paymentMethod || 'stripe',
    currency: item.currency || 'USD',
    createdAt: item.date,
    confirmationDate: item.date,
    event: {
      title: item?.event?.title || 'Event',
      images: { featured: item?.event?.image },
      dateTime: { start: item?.event?.date || item?.date },
      venue: { name: item?.event?.venueName || null }
    }
  });

  useEffect(() => {
    // When API data arrives, use it if non-empty. Otherwise fallback to localStorage or seed samples.
    if (Array.isArray(data) && data.length > 0) {
      setRows(data);
      return;
    }
    try {
      const raw = localStorage.getItem('paymentHistory');
      let local = raw ? JSON.parse(raw) : [];
      if (!local || local.length === 0) {
        // seed demo items (30 rows)
        const titles = [
          'Tech Innovators Meetup','Community Coding Night','React Workshop','AI Summit','Design Systems Day','Cloud Bootcamp','Node.js Conf','Startup Pitch Night','Open Source Sprint','Hackathon Finals','JS Monthly','Data Viz Expo',
          'Flutter Fest','Kotlin Konf','Angular Day','Next.js Live','Python Pune','GoLang Gurus','Rust Rally','CyberSec Summit','DevOps Day','Product Camp','UX Delhi','AI in Healthcare','FinTech Forum','ML Study Jam','Web3 Weekend','Cloud Native Con','Django Days'
        ];
        const venues = ['City Hall','Innovation Hub','Tech Park','Convention Center','Design Lab','Cloud Arena','Dev Center','Pitch Arena','Open Lab','Main Auditorium','JS Hub','Expo Grounds','Orbit Tower','Metro Plaza'];
        const methods = ['upi','card','netbanking','wallet','stripe'];
        const now = Date.now();
        local = Array.from({ length: 30 }).map((_, i) => ({
          id: `DEMO-${3000 + i}`,
          date: new Date(now - (i + 2) * 24 * 60 * 60 * 1000 - (i % 5) * 60 * 60 * 1000).toISOString(),
          amount: i % 5 === 0 ? 0 : (199 + (i % 8) * 150),
          status: i % 9 === 0 ? 'refunded' : (i % 11 === 0 ? 'pending' : 'confirmed'),
          event: { title: titles[i % titles.length], image: '/api/placeholder/80/80', venueName: venues[i % venues.length], date: new Date(now - (i + 1) * 24 * 60 * 60 * 1000).toISOString() },
          tickets: { count: (i % 4) + 1 },
          receiptUrl: null,
          paymentMethod: methods[i % methods.length],
          currency: 'INR',
        }));
        localStorage.setItem('paymentHistory', JSON.stringify(local));
      }
      setRows(local.map(mapLocalToBooking));
    } catch {
      setRows([]);
    }
  }, [data]);

  const filtered = useMemo(() => {
    let list = (rows || []).slice();
    if (q) {
      const s = q.toLowerCase();
      list = list.filter(b => (b.event?.title || '').toLowerCase().includes(s) || (b.bookingId || '').toLowerCase().includes(s));
    }
    if (status !== 'all') list = list.filter(b => (b.bookingStatus || '').toLowerCase() === status);
    if (startDate) list = list.filter(b => new Date(b.createdAt || b.confirmationDate) >= new Date(startDate));
    if (endDate) list = list.filter(b => new Date(b.createdAt || b.confirmationDate) <= new Date(endDate));
    if (sort === 'newest') list.sort((a,b) => new Date(b.createdAt||b.confirmationDate) - new Date(a.createdAt||a.confirmationDate));
    if (sort === 'amount-desc') list.sort((a,b) => Number(b.totalAmount||0) - Number(a.totalAmount||0));
    if (sort === 'amount-asc') list.sort((a,b) => Number(a.totalAmount||0) - Number(b.totalAmount||0));
    return list;
  }, [rows, q, status, sort, startDate, endDate]);

  // Pagination and summaries
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize), [filtered, currentPage, pageSize]);

  const summary = useMemo(() => {
    const totalSpent = filtered.reduce((s, b) => s + Number(b.totalAmount || 0), 0);
    const totalTickets = filtered.reduce((s, b) => s + Number(b.attendees?.length || 0), 0);
    const confirmed = filtered.filter(b => (b.bookingStatus || '').toLowerCase() === 'confirmed').length;
    return { totalSpent, totalTickets, confirmed, count: filtered.length };
  }, [filtered]);

  const exportCSV = () => {
    const csv = toCSV(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'payment_history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Payment History', 14, 16);
    doc.setFontSize(10);
    let y = 24;
    filtered.slice(0, 30).forEach((b, idx) => {
      const line = `${idx+1}. ${b.event?.title || 'Event'} | ${formatMoney(b.totalAmount)} | ${b.attendees?.length || 0} ticket(s) | ${b.bookingStatus} | ${formatDate(b.createdAt || b.confirmationDate)}`;
      doc.text(line, 14, y);
      y += 6;
      if (y > 280) { doc.addPage(); y = 16; }
    });
    doc.save('payment_history.pdf');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-900">Payment History</h1>
          <div className="flex space-x-2">
            <button onClick={exportCSV} className="btn btn-ghost"><Download className="w-4 h-4 mr-2"/>CSV</button>
            <button onClick={exportPDF} className="btn btn-ghost"><Download className="w-4 h-4 mr-2"/>PDF</button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-sm text-gray-500">Total Spent</div>
            <div className="text-xl font-semibold">{formatMoney(summary.totalSpent)}</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-sm text-gray-500">Tickets</div>
            <div className="text-xl font-semibold">{summary.totalTickets}</div>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="text-sm text-gray-500">Confirmed</div>
            <div className="text-xl font-semibold">{summary.confirmed} / {summary.count}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <div className="flex items-center border rounded-lg px-3 py-2">
              <Search className="w-4 h-4 text-gray-500 mr-2"/>
              <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by event or booking ID" className="w-full outline-none"/>
            </div>
            <div className="flex items-center border rounded-lg px-3 py-2">
              <Filter className="w-4 h-4 text-gray-500 mr-2"/>
              <select value={status} onChange={e=>setStatus(e.target.value)} className="w-full outline-none">
                <option value="all">All Status</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div>
              <select value={sort} onChange={e=>setSort(e.target.value)} className="w-full border rounded-lg px-3 py-2">
                <option value="newest">Sort by Newest</option>
                <option value="amount-desc">Amount: High to Low</option>
                <option value="amount-asc">Amount: Low to High</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={startDate} onChange={e=>{ setStartDate(e.target.value); setPage(1); }} className="w-full border rounded-lg px-3 py-2"/>
              <input type="date" value={endDate} onChange={e=>{ setEndDate(e.target.value); setPage(1); }} className="w-full border rounded-lg px-3 py-2"/>
            </div>
            <div>
              <select value={pageSize} onChange={(e)=>{ setPageSize(Number(e.target.value)||5); setPage(1); }} className="w-full border rounded-lg px-3 py-2">
                <option value={5}>5 per page</option>
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
              </select>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="text-gray-600">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="text-gray-600">No payments found.</div>
        ) : (
          <>
          <ul className="space-y-3">
            {paged.map((b) => (
              <li key={b._id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-start justify-between">
                  <div className="flex items-start">
                    <img src={b.event?.images?.featured || '/api/placeholder/80/80'} alt={b.event?.title} className="w-16 h-16 rounded object-cover mr-4"/>
                    <div>
                      <div className="font-semibold text-gray-900">{b.event?.title || 'Event'}</div>
                      <div className="text-sm text-gray-600 flex items-center space-x-3">
                        <span className="flex items-center"><Calendar className="w-4 h-4 mr-1"/>{b.event?.dateTime?.start ? new Date(b.event.dateTime.start).toLocaleDateString() : '-'}</span>
                        {b.event?.venue?.name && (<span className="flex items-center"><MapPin className="w-4 h-4 mr-1"/>{b.event.venue.name}</span>)}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">Booking ID: {b.bookingId}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold text-gray-900">{formatMoney(b.totalAmount)}</div>
                    <div className="text-sm text-gray-600">{b.attendees?.length || 0} ticket(s) • {b.currency || 'USD'} • {b.paymentMethod || 'stripe'}</div>
                    <div className={`inline-block mt-2 px-2 py-1 rounded-full text-xs font-medium ${
                      b.bookingStatus === 'confirmed' ? 'bg-green-100 text-green-800' :
                      b.bookingStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      b.bookingStatus === 'cancelled' ? 'bg-red-100 text-red-800' :
                      b.bookingStatus === 'refunded' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                    }`}>{b.bookingStatus}</div>
                    <div className="mt-2 flex justify-end space-x-2">
                      {b.receiptUrl && (
                        <a href={b.receiptUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm"><ExternalLink className="w-4 h-4 mr-1"/>Receipt</a>
                      )}
                      <button className="btn btn-ghost btn-sm" onClick={()=>alert('Receipt resent (demo)')} title="Resend receipt"><Mail className="w-4 h-4 mr-1"/>Resend</button>
                      {b.bookingStatus === 'confirmed' && (
                        <button className="btn btn-ghost btn-sm" onClick={async ()=>{
                          try {
                            await api.post(`/payments/refund/${b._id}`);
                            alert('Refund requested');
                          } catch (e) {
                            alert(e.message || 'Refund failed');
                          }
                        }} title="Refund"><RotateCcw className="w-4 h-4 mr-1"/>Refund</button>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {/* Pagination controls */}
          {filtered.length > pageSize && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-600">Page {currentPage} of {totalPages} • {filtered.length} results</div>
              <div className="space-x-2">
                <button className="btn btn-ghost btn-sm" disabled={currentPage<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}>Previous</button>
                <button className="btn btn-ghost btn-sm" disabled={currentPage>=totalPages} onClick={()=>setPage(p=>Math.min(totalPages,p+1))}>Next</button>
              </div>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentHistory;
