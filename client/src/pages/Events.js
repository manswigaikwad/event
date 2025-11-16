import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from 'react-query';
import api from '../lib/api';
import { CardSkeleton } from '../components/ui/Skeleton';
import AnalyticsCard from '../components/ui/AnalyticsCard';
import {
  Search,
  Calendar,
  MapPin,
  Users,
  Clock,
  Star,
  Heart,
  Share2,
  Grid,
  List,
  Music,
  Briefcase,
  GraduationCap,
  Trophy,
  Camera,
  Coffee,
  Gamepad2,
  Sparkles
} from 'lucide-react';

const Events = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('grid');
  const resultsRef = useRef(null);
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    city: searchParams.get('location') || '',
    dateRange: searchParams.get('dateRange') || '',
    priceRange: searchParams.get('priceRange') || '',
    sortBy: searchParams.get('sortBy') || 'dateTime.start',
    page: Number(searchParams.get('page') || 1),
  });

  // Map UI category labels to backend API category slugs
  const mapUiCategoryToApi = (label) => {
    const map = {
      'Technology': 'conference',
      'Business': 'conference',
      'Arts & Culture': 'exhibition',
      'Sports': 'sports',
      'Music': 'concert',
      'Food & Drink': 'festival',
      'Health & Wellness': 'seminar',
      'Education': 'workshop',
      'Networking': 'networking',
    };
    return map[label] || label;
  };

  const categories = [
    'All Categories',
    'Technology',
    'Business',
    'Arts & Culture',
    'Sports',
    'Music',
    'Food & Drink',
    'Health & Wellness',
    'Education',
    'Networking'
  ];

  const categoryCards = [
    { key: 'Music', label: 'Concerts', icon: Music, color: 'bg-pink-100 text-pink-600' },
    { key: 'Business', label: 'Conferences', icon: Briefcase, color: 'bg-sky-100 text-sky-600' },
    { key: 'Education', label: 'Workshops', icon: GraduationCap, color: 'bg-emerald-100 text-emerald-600' },
    { key: 'Arts & Culture', label: 'Festivals', icon: Sparkles, color: 'bg-orange-100 text-orange-600' },
    { key: 'Sports', label: 'Sports', icon: Trophy, color: 'bg-yellow-100 text-yellow-700' },
    { key: 'Arts & Culture', label: 'Exhibitions', icon: Camera, color: 'bg-violet-100 text-violet-600' },
    { key: 'Networking', label: 'Networking', icon: Coffee, color: 'bg-teal-100 text-teal-600' },
    { key: 'Technology', label: 'Gaming', icon: Gamepad2, color: 'bg-rose-100 text-rose-600' },
  ];

  const sortOptions = [
    { value: 'dateTime.start', label: 'Date' },
    { value: '-pricing.amount', label: 'Price' },
    { value: '-views', label: 'Popularity' },
    { value: 'title', label: 'Name' }
  ];

  // Fetch events with filters
  const { data: eventsData, isLoading, error } = useQuery([
    'events',
    filters,
  ], async () => {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.category && filters.category !== 'All Categories') {
      params.append('category', mapUiCategoryToApi(filters.category));
    }
    if (filters.city) params.append('city', filters.city);
    if (filters.dateRange) params.append('dateRange', filters.dateRange);
    if (filters.priceRange) params.append('priceRange', filters.priceRange);
    if (filters.sortBy) params.append('sortBy', filters.sortBy);
    if (filters.page) params.append('page', String(filters.page));

    const res = await api.get(`/events?${params.toString()}`);
    return res.data; // { success, events, pagination }
  }, {
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });

  const events = eventsData?.events || [];
  const pagination = eventsData?.pagination || { current: 1, pages: 1, total: 0 };

  const metrics = useMemo(() => {
    const views = events.reduce((sum, e) => sum + (Number(e.views) || 0), 0);
    const conversions = events.reduce((sum, e) => sum + (Number(e.registrationSettings?.currentAttendees) || 0), 0);
    const revenue = events.reduce((sum, e) => {
      if (e.pricing?.type !== 'paid') return sum;
      const price = Number(e.pricing?.amount) || 0;
      const sold = Number(e.registrationSettings?.currentAttendees) || 0;
      return sum + price * sold;
    }, 0);
    const trend = events.slice(0, 12).map((e) => Number(e.views) || Math.floor(Math.random() * 20) + 5);
    return { views, conversions, revenue, trend };
  }, [events]);

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value, page: key === 'page' ? value : 1 };
    setFilters(newFilters);

    // Update URL params
    const newParams = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (!v || v === 'All Categories') return;
      if (k === 'city' && v) newParams.set('location', v);
      else newParams.set(k, String(v));
    });
    setSearchParams(newParams);
  };

  const handleCategoryClick = (key) => {
    // Map UI label to API category and apply filter, then scroll to results
    const apiCategory = mapUiCategoryToApi(key);
    handleFilterChange('category', apiCategory);
    // Smooth scroll to the results section
    setTimeout(() => {
      if (resultsRef.current) {
        resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 0);
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      category: '',
      city: '',
      dateRange: '',
      priceRange: '',
      sortBy: 'dateTime.start',
      page: 1,
    });
    setSearchParams({});
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatPrice = (pricing) => {
    if (!pricing || pricing.type === 'free') return 'Free';
    return `₹${Number(pricing.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const EventCard = ({ event, index }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className={`group relative bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden ${
        viewMode === 'list' ? 'flex' : ''
      }`}
    >
      <div className={`relative ${viewMode === 'list' ? 'w-64 flex-shrink-0' : 'aspect-video'}`}>
        <img
          src={event.images?.featured || '/api/placeholder/400/240'}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-4 left-4">
          <span className="bg-primary-600 text-white px-3 py-1 rounded-full text-sm font-medium">
            {event.category}
          </span>
        </div>
        <div className="absolute top-4 right-4 flex space-x-2">
          <button className="p-2 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors">
            <Heart className="w-4 h-4 text-gray-600" />
          </button>
          <button className="p-2 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors">
            <Share2 className="w-4 h-4 text-gray-600" />
          </button>
        </div>
        {event.isPromoted && (
          <div className="absolute bottom-4 left-4">
            <span className="bg-yellow-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center">
              <Star className="w-3 h-3 mr-1" />
              Featured
            </span>
          </div>
        )}
      </div>

      <div className={`p-6 ${viewMode === 'list' ? 'flex-1' : ''}`}>
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary-600 transition-colors line-clamp-2">
            {event.title}
          </h3>
          <div className="text-right ml-4">
            <div className="text-2xl font-bold text-primary-600">
              {formatPrice(event.pricing)}
            </div>
          </div>
        </div>

        <p className="text-gray-600 mb-4 line-clamp-2">{event.shortDescription || event.description}</p>

        <div className="space-y-2 mb-4">
          <div className="flex items-center text-sm text-gray-500">
            <Calendar className="w-4 h-4 mr-2" />
            {formatDate(event.dateTime?.start)}
          </div>
          <div className="flex items-center text-sm text-gray-500">
            <Clock className="w-4 h-4 mr-2" />
            {new Date(event.dateTime?.start).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true
            })}
          </div>
          <div className="flex items-center text-sm text-gray-500">
            <MapPin className="w-4 h-4 mr-2" />
            {event.venue?.name}, {event.venue?.address?.city}
          </div>
          <div className="flex items-center text-sm text-gray-500">
            <Users className="w-4 h-4 mr-2" />
            {event.registrationSettings?.currentAttendees || 0} attending
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <img
              src={event.organizer?.profileImage || '/api/placeholder/32/32'}
              alt={event.organizer?.firstName}
              className="w-8 h-8 rounded-full"
            />
            <span className="text-sm text-gray-600">by {event.organizer?.firstName} {event.organizer?.lastName}</span>
          </div>
          <Link
            to={`/events/${event._id}`}
            className="btn btn-primary btn-sm"
          >
            View Details
          </Link>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Analytics summary */}
        <div className="mb-8">
          <AnalyticsCard
            title="Analytics"
            subtitle="Track views, conversions and sales"
            views={metrics.views}
            conversions={metrics.conversions}
            revenue={metrics.revenue}
            trend={metrics.trend}
          />
        </div>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Discover Events</h1>
              <p className="mt-2 text-gray-600">
                Find amazing events happening near you
              </p>
            </div>
            <div className="mt-4 lg:mt-0 flex items-center space-x-4">
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Grid className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-md transition-colors ${
                    viewMode === 'list'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <List className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Categories quick grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
          {categoryCards.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => handleCategoryClick(c.key)}
              className="group bg-white rounded-2xl shadow-sm hover:shadow-md transition p-4 flex items-center text-left"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mr-3 ${c.color}`}>
                <c.icon className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="font-semibold text-gray-900 group-hover:text-primary-600">{c.label}</div>
                <div className="text-xs text-gray-500">Explore {c.key}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className="lg:w-80">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
                <button
                  onClick={clearFilters}
                  className="text-sm text-primary-600 hover:text-primary-700"
                >
                  Clear All
                </button>
              </div>

              <div className="space-y-6">
                {/* Search */}
                <div>
                  <label className="label">Search Events</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={filters.search}
                      onChange={(e) => handleFilterChange('search', e.target.value)}
                      className="input pl-10"
                      placeholder="Search by title, description..."
                    />
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="label">Category</label>
                  <select
                    value={filters.category}
                    onChange={(e) => handleFilterChange('category', e.target.value)}
                    className="input"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category === 'All Categories' ? '' : category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Location */}
                <div>
                  <label className="label">Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={filters.city}
                      onChange={(e) => handleFilterChange('city', e.target.value)}
                      className="input pl-10"
                      placeholder="City, state, or venue"
                    />
                  </div>
                </div>

                {/* Date Range */}
                <div>
                  <label className="label">Date Range</label>
                  <select
                    value={filters.dateRange}
                    onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                    className="input"
                  >
                    <option value="">Any Date</option>
                    <option value="today">Today</option>
                    <option value="tomorrow">Tomorrow</option>
                    <option value="this-week">This Week</option>
                    <option value="this-weekend">This Weekend</option>
                    <option value="next-week">Next Week</option>
                    <option value="this-month">This Month</option>
                    <option value="next-month">Next Month</option>
                  </select>
                </div>

                {/* Price Range */}
                <div>
                  <label className="label">Price Range</label>
                  <select
                    value={filters.priceRange}
                    onChange={(e) => handleFilterChange('priceRange', e.target.value)}
                    className="input"
                  >
                    <option value="">Any Price</option>
                    <option value="free">Free</option>
                    <option value="0-500">₹0 - ₹500</option>
                    <option value="500-1000">₹500 - ₹1,000</option>
                    <option value="1000-5000">₹1,000 - ₹5,000</option>
                    <option value="5000+">₹5,000+</option>
                  </select>
                </div>

                {/* Sort By */}
                <div>
                  <label className="label">Sort By</label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                    className="input"
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Events Grid/List */}
          <div className="flex-1" ref={resultsRef} id="events-results">
            {/* Results Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {pagination.total} Events Found
                </h2>
                {filters.search && (
                  <p className="text-gray-600">
                    Results for "{filters.search}"
                  </p>
                )}
              </div>
            </div>

            {/* Related by category */}
            {filters.category && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">Related events</h3>
                  <button
                    className="text-sm text-primary-600 hover:text-primary-700"
                    onClick={() => handleFilterChange('page', 1)}
                  >
                    View all
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {events.slice(0, 5).map((e, i) => (
                    <EventCard key={`rel-${e._id}`} event={e} index={i} />
                  ))}
                </div>
              </div>
            )}

            {/* Loading State */}
            {isLoading && (
              <div className={`${viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6' : 'space-y-6'}`}>
                {[...Array(viewMode === 'grid' ? 6 : 3)].map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="text-center py-12">
                <div className="text-red-600 mb-4">Failed to load events</div>
                <button
                  onClick={() => window.location.reload()}
                  className="btn btn-primary"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* Events Grid/List */}
            {!isLoading && !error && (
              <>
                <div className={`${
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'
                    : 'space-y-6'
                }`}>
                  {events.map((event, index) => (
                    <EventCard key={event._id} event={event} index={index} />
                  ))}
                </div>

                {/* Empty State */}
                {events.length === 0 && (
                  <div className="text-center py-12">
                    <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="w-12 h-12 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      No events found
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Try adjusting your filters or search terms
                    </p>
                    <button
                      onClick={clearFilters}
                      className="btn btn-primary"
                    >
                      Clear Filters
                    </button>
                  </div>
                )}

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="flex items-center justify-center mt-12">
                    <div className="flex items-center space-x-2">
                      {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => handleFilterChange('page', page)}
                          className={`px-4 py-2 rounded-lg transition-colors ${
                            page === pagination.current
                              ? 'bg-primary-600 text-white'
                              : 'bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Events;
