import React from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useQuery } from 'react-query';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Users, ArrowLeft } from 'lucide-react';
import api from '../lib/api';
import { CardSkeleton } from '../components/ui/Skeleton';

const formatDate = (dateString) => {
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
    });
  } catch {
    return '';
  }
};

const formatINR = (val) => (Number(val) === 0 ? 'Free' : `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

const CategoryEvents = () => {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Number(searchParams.get('page') || 1);

  const { data, isLoading, error } = useQuery(['category-events', category, page], async () => {
    const params = new URLSearchParams();
    params.set('category', category);
    params.set('page', String(page));
    const res = await api.get(`/events?${params.toString()}`);
    return res.data; // { events, pagination }
  }, { keepPreviousData: true, staleTime: 5 * 60 * 1000 });

  const events = data?.events || [];
  const pagination = data?.pagination || { current: 1, pages: 1, total: 0 };

  const setPage = (p) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(p));
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button onClick={() => window.history.back()} className="flex items-center text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-5 h-5 mr-2" /> Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">{category} Events</h1>
          <p className="text-gray-600">Explore handpicked {category} events</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (<CardSkeleton key={i} />))}
          </div>
        )}

        {error && (
          <div className="text-center py-12">
            <div className="text-red-600 mb-4">Failed to load events</div>
            <button onClick={() => window.location.reload()} className="btn btn-primary">Try Again</button>
          </div>
        )}

        {!isLoading && !error && (
          <>
            <div className="mb-4 text-gray-700">{pagination.total} results</div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {events.map((event, index) => (
                <motion.div
                  key={event._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className="bg-white rounded-2xl shadow-sm hover:shadow-md transition overflow-hidden"
                >
                  <div className="aspect-video relative">
                    <img src={event.images?.featured || '/api/placeholder/400/240'} alt={event.title} className="w-full h-full object-cover" />
                    {event.category && (
                      <span className="absolute top-4 left-4 bg-primary-600 text-white px-3 py-1 rounded-full text-sm">{event.category}</span>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">{event.title}</h3>
                      <div className="ml-3 text-primary-600 font-bold">
                        {event.pricing?.type === 'free' ? 'Free' : formatINR(event.pricing?.amount || 0)}
                      </div>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex items-center"><Calendar className="w-4 h-4 mr-2" /> {formatDate(event.dateTime?.start)}</div>
                      <div className="flex items-center"><MapPin className="w-4 h-4 mr-2" /> {event.venue?.name}, {event.venue?.address?.city}</div>
                      <div className="flex items-center"><Users className="w-4 h-4 mr-2" /> {event.registrationSettings?.currentAttendees || 0} attending</div>
                    </div>
                    <div className="flex justify-end">
                      <Link to={`/events/${event._id}`} className="btn btn-primary btn-sm">View Details</Link>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-center mt-10">
                <div className="flex items-center space-x-2">
                  {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`px-4 py-2 rounded-lg transition-colors ${p === pagination.current ? 'bg-primary-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default CategoryEvents;
