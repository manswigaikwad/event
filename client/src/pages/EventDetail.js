import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Star,
  Heart,
  Share2,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Minus,
  CreditCard,
  Shield,
  Mail,
  Phone,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import api from '../lib/api';

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const isAuthenticated = !!token;
  const queryClient = useQueryClient();
  
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showImageModal, setShowImageModal] = useState(false);
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [isLiked, setIsLiked] = useState(false);

  // Fetch event details
  const { data: event, isLoading, error } = useQuery(['event', id], async () => {
    const res = await api.get(`/events/${id}`);
    return res.data.event;
  });

  // Check if user has liked this event (stubbed UI only)
  useEffect(() => {
    if (user && event) {
      setIsLiked(false);
    }
  }, [user, event]);

  // Like/Unlike event mutation (call backend)
  const likeMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/events/${id}/like`);
      return res.data;
    },
    onSuccess: (data) => {
      setIsLiked(data.action === 'liked');
      queryClient.invalidateQueries(['event', id]);
      toast.success(data.action === 'liked' ? 'Added to favorites' : 'Removed from favorites');
    },
    onError: () => {
      toast.error('Failed to update favorites');
    }
  });

  // Booking mutation
  const bookingMutation = useMutation({
    mutationFn: async (bookingData) => {
      const res = await api.post('/payments/create-intent', bookingData);
      return res.data;
    },
    onSuccess: (data) => {
      // Redirect to payment page with client secret (implement a payment page if needed)
      toast.success('Payment intent created');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to create booking');
    }
  });

  const handleLike = () => {
    if (!isAuthenticated) {
      toast.error('Please login to add to favorites');
      return;
    }
    likeMutation.mutate();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: event.description,
          url: window.location.href
        });
      } catch (error) {
        navigator.clipboard.writeText(window.location.href);
        toast.success('Link copied to clipboard');
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  const handleBooking = () => {
    if (!isAuthenticated) {
      toast.error('Please login to book tickets');
      navigate('/login');
      return;
    }

    const bookingData = {
      eventId: event._id,
      attendees: Array(ticketQuantity).fill(null).map((_, index) => ({
        firstName: index === 0 ? user?.firstName || '' : '',
        lastName: index === 0 ? user?.lastName || '' : '',
        email: index === 0 ? user?.email || '' : '',
        phone: index === 0 ? user?.phone || '' : '',
      })),
    };

    bookingMutation.mutate(bookingData);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getTicketPrice = () => {
    return event?.pricing?.type === 'free' ? 0 : (event?.pricing?.amount || 0);
  };

  const getTotalPrice = () => {
    return getTicketPrice() * ticketQuantity;
  };

  const formatINR = (val) => (Number(val) === 0 ? 'Free' : `₹${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

  const isEventFull = () => {
    return (event?.registrationSettings?.currentAttendees || 0) >= (event?.venue?.capacity || Infinity);
  };

  const isEventPast = () => {
    return new Date(event?.dateTime?.start) < new Date();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner w-8 h-8"></div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">Event not found</div>
          <Link to="/events" className="btn btn-primary">
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Back Button */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Events
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Image Gallery */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="relative aspect-video">
                <img
                  src={event.images?.featured || '/api/placeholder/800/400'}
                  alt={event.title}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setShowImageModal(true)}
                />
                {event.images?.gallery?.length > 1 && (
                  <>
                    <button
                      onClick={() => setSelectedImageIndex(
                        selectedImageIndex === 0 ? event.images.gallery.length - 1 : selectedImageIndex - 1
                      )}
                      className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setSelectedImageIndex(
                        selectedImageIndex === event.images.gallery.length - 1 ? 0 : selectedImageIndex + 1
                      )}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
                <div className="absolute top-4 left-4">
                  <span className="bg-primary-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                    {event.category}
                  </span>
                </div>
                <div className="absolute top-4 right-4 flex space-x-2">
                  <button
                    onClick={handleLike}
                    className={`p-2 backdrop-blur-sm rounded-full transition-colors ${
                      isLiked 
                        ? 'bg-red-500 text-white' 
                        : 'bg-white/90 text-gray-600 hover:bg-white'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    onClick={handleShare}
                    className="p-2 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-colors"
                  >
                    <Share2 className="w-5 h-5 text-gray-600" />
                  </button>
                </div>
                {event.isPromoted && (
                  <div className="absolute bottom-4 left-4">
                    <span className="bg-yellow-500 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center">
                      <Star className="w-4 h-4 mr-1" />
                      Featured Event
                    </span>
                  </div>
                )}
              </div>
              
              {/* Image Thumbnails */}
              {event.images?.gallery?.length > 1 && (
                <div className="p-4 flex space-x-2 overflow-x-auto">
                  {event.images.gallery.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                        index === selectedImageIndex 
                          ? 'border-primary-600' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <img
                        src={image}
                        alt={`${event.title} ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Event Details */}
            <div className="bg-white rounded-2xl shadow-sm p-8">
              <div className="mb-6">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">{event.title}</h1>
                <p className="text-lg text-gray-600 leading-relaxed">{event.description}</p>
              </div>

              {/* Event Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="space-y-4">
                  <div className="flex items-center">
                    <Calendar className="w-5 h-5 text-primary-600 mr-3" />
                    <div>
                      <div className="font-medium text-gray-900">
                        {formatDate(event.dateTime?.start)}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <Clock className="w-5 h-5 text-primary-600 mr-3" />
                    <div>
                      <div className="font-medium text-gray-900">
                        {formatTime(event.dateTime?.start)}
                      </div>
                      {event.dateTime?.end && (
                        <div className="text-sm text-gray-600">
                          to {formatTime(event.dateTime.end)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-start">
                    <MapPin className="w-5 h-5 text-primary-600 mr-3 mt-0.5" />
                    <div>
                      <div className="font-medium text-gray-900">{event.venue?.name}</div>
                      <div className="text-sm text-gray-600">
                        {event.venue?.address?.street}, {event.venue?.address?.city}, {event.venue?.address?.state}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <Users className="w-5 h-5 text-primary-600 mr-3" />
                    <div>
                      <div className="font-medium text-gray-900">
                        {event.registrationSettings?.currentAttendees || 0} / {event.venue?.capacity} attending
                      </div>
                      <div className="text-sm text-gray-600">
                        {(event.venue?.capacity || 0) - (event.registrationSettings?.currentAttendees || 0)} spots remaining
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Organizer Info */}
              {event.organizer && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Organized by</h3>
                  <div className="flex items-center space-x-4">
                    <img
                      src={event.organizer?.profileImage || '/api/placeholder/64/64'}
                      alt={`${event.organizer?.firstName} ${event.organizer?.lastName}`}
                      className="w-16 h-16 rounded-full"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{event.organizer?.firstName} {event.organizer?.lastName}</div>
                      {event.organizer?.email && (
                        <a
                          href={`mailto:${event.organizer.email}`}
                          className="text-primary-600 hover:text-primary-700 text-sm flex items-center"
                        >
                          <Mail className="w-4 h-4 mr-1" />
                          Contact
                        </a>
                      )}
                      {event.organizer?.phone && (
                        <a
                          href={`tel:${event.organizer.phone}`}
                          className="text-primary-600 hover:text-primary-700 text-sm flex items-center"
                        >
                          <Phone className="w-4 h-4 mr-1" />
                          Call
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Agenda */}
              {event.agenda && event.agenda.length > 0 && (
                <div className="border-t pt-6 mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Agenda</h3>
                  <div className="space-y-4">
                    {event.agenda.map((item, index) => (
                      <div key={index} className="flex">
                        <div className="w-20 text-sm text-gray-600 font-medium">
                          {item.time}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{item.title}</div>
                          {item.description && (
                            <div className="text-sm text-gray-600 mt-1">{item.description}</div>
                          )}
                          {item.speaker && (
                            <div className="text-sm text-primary-600 mt-1">by {item.speaker}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          {/* Booking Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-8">
              <div className="mb-6">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-3xl font-bold text-primary-600">
                    {getTicketPrice() === 0 ? 'Free' : formatINR(getTicketPrice())}
                  </span>
                </div>
                <div className="text-sm text-gray-600">per ticket</div>
              </div>

              {/* Quantity Selection */}
              <div className="mb-6">
                <label className="label">Number of Tickets</label>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setTicketQuantity(Math.max(1, ticketQuantity - 1))}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    disabled={ticketQuantity <= 1}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="text-xl font-medium w-12 text-center">{ticketQuantity}</span>
                  <button
                    onClick={() => setTicketQuantity(Math.min(10, ticketQuantity + 1))}
                    className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    disabled={ticketQuantity >= 10}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-sm text-gray-600 mt-1">Maximum 10 tickets per order</div>
              </div>

              {/* Total Price */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Total</span>
                  <span className="text-2xl font-bold text-primary-600">
                    {getTotalPrice() === 0 ? 'Free' : formatINR(getTotalPrice())}
                  </span>
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {ticketQuantity} ticket{ticketQuantity > 1 ? 's' : ''} × {getTicketPrice() === 0 ? 'Free' : formatINR(getTicketPrice())}
                </div>
              </div>

              {/* Booking Button */}
              <button
                onClick={handleBooking}
                disabled={isEventFull() || isEventPast() || bookingMutation.isLoading}
                className={`btn btn-lg w-full mb-4 ${
                  isEventFull() || isEventPast() 
                    ? 'btn-gray cursor-not-allowed' 
                    : 'btn-primary'
                }`}
              >
                {bookingMutation.isLoading ? (
                  <div className="loading-spinner w-5 h-5 mr-2"></div>
                ) : (
                  <CreditCard className="w-5 h-5 mr-2" />
                )}
                {isEventPast() 
                  ? 'Event Has Passed' 
                  : isEventFull() 
                    ? 'Event Full' 
                    : bookingMutation.isLoading 
                      ? 'Processing...' 
                      : getTotalPrice() === 0 
                        ? 'Register for Free' 
                        : 'Book Now'
                }
              </button>

              {/* Security Badge */}
              <div className="flex items-center justify-center text-sm text-gray-600">
                <Shield className="w-4 h-4 mr-2" />
                Secure payment powered by Stripe
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Image Modal */}
      <AnimatePresence>
        {showImageModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
            onClick={() => setShowImageModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-4xl max-h-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={event.images?.gallery?.[selectedImageIndex] || event.images?.featured}
                alt={event.title}
                className="max-w-full max-h-full object-contain"
              />
              <button
                onClick={() => setShowImageModal(false)}
                className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              {event.images?.gallery?.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImageIndex(
                      selectedImageIndex === 0 ? event.images.gallery.length - 1 : selectedImageIndex - 1
                    )}
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    onClick={() => setSelectedImageIndex(
                      selectedImageIndex === event.images.gallery.length - 1 ? 0 : selectedImageIndex + 1
                    )}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EventDetail;
