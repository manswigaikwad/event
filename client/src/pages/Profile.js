import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from 'react-query';
import api from '../lib/api';
import { CardSkeleton } from '../components/ui/Skeleton';
import {
  User,
  Calendar,
  Settings,
  Edit3,
  Camera,
  Download,
  Eye,
  Heart,
  Star
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

const Profile = () => {
  const { user, updateProfile, uploadAvatar, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');
  const pageSize = 5;
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    dateOfBirth: user?.dateOfBirth || '',
    address: user?.address || {}
  });

  // Fetch user bookings
  const { data: bookings = [], isLoading: bookingsLoading } = useQuery(['user-bookings'], async () => {
    const res = await api.get('/payments/history');
    return res.data.bookings || [];
  }, { staleTime: 5 * 60 * 1000 });

  const filteredBookings = (bookings || []).filter((b) =>
    statusFilter === 'all' ? true : (b.bookingStatus || '').toLowerCase() === statusFilter
  );
  const totalPages = Math.max(1, Math.ceil((filteredBookings.length || 0) / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedBookings = filteredBookings.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Fetch liked events
  const { data: likedEvents = [], isLoading: likedLoading } = useQuery(['liked-events'], async () => {
    const res = await api.get('/events/liked');
    return res.data.events || [];
  }, { staleTime: 5 * 60 * 1000 });

  const handleSave = async () => {
    const result = await updateProfile(formData);
    if (result.success) {
      setIsEditing(false);
    }
  };

  const handleAvatarUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      await uploadAvatar(file);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'bookings', label: 'My Bookings', icon: Calendar },
    { id: 'favorites', label: 'My Favorites', icon: Heart },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const EventMiniCard = ({ event }) => (
    <div className="group bg-white rounded-2xl shadow-sm hover:shadow-md transition p-4">
      <div className="relative aspect-video rounded-xl overflow-hidden mb-3">
        <img src={event.images?.featured || '/api/placeholder/400/240'} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
        {event.isPromoted && (
          <span className="absolute top-3 left-3 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full flex items-center"><Star className="w-3 h-3 mr-1"/> Featured</span>
        )}
      </div>
      <div className="flex items-start justify-between">
        <div className="pr-3">
          <div className="text-sm text-gray-500 mb-1">{event.category}</div>
          <h3 className="font-semibold text-gray-900 line-clamp-1">{event.title}</h3>
          <div className="text-sm text-gray-600 mt-1 flex items-center">
            <Calendar className="w-4 h-4 mr-1" /> {event.dateTime?.start ? new Date(event.dateTime.start).toLocaleDateString() : ''}
          </div>
        </div>
        <div className="text-right">
          <div className="text-primary-600 font-semibold">{!event.pricing || event.pricing.type === 'free' ? 'Free' : `$${event.pricing.amount}`}</div>
          <Link to={`/events/${event._id}`} className="btn btn-ghost btn-sm mt-2">View</Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm p-8 mb-8">
          <div className="flex items-center space-x-6">
            <div className="relative">
              <img
                src={user?.profileImage || '/api/placeholder/100/100'}
                alt={user?.fullName}
                className="w-24 h-24 rounded-full object-cover"
              />
              <label className="absolute bottom-0 right-0 p-2 bg-primary-600 text-white rounded-full cursor-pointer hover:bg-primary-700 transition-colors">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900">{user?.fullName}</h1>
              <p className="text-gray-600">{user?.email}</p>
              <div className="flex items-center space-x-4 mt-2">
                <span className="text-sm text-gray-500">Member since {user?.createdAt ? new Date(user.createdAt).getFullYear() : '—'}</span>
                <span className="text-sm text-gray-500">•</span>
                <span className="text-sm text-gray-500">{bookings.length} events attended</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-8">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 py-4 border-b-2 font-medium text-sm transition-colors ${
                      activeTab === tab.id
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-8">
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Personal Information</h2>
                  <button
                    onClick={() => (isEditing ? handleSave() : setIsEditing(true))}
                    disabled={loading}
                    className="btn btn-primary btn-sm"
                  >
                    <Edit3 className="w-4 h-4 mr-2" />
                    {isEditing ? 'Save Changes' : 'Edit Profile'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="label">First Name</label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Last Name</label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Phone</label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Date of Birth</label>
                    <input
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                      disabled={!isEditing}
                      className="input"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Bookings Tab */}
            {activeTab === 'bookings' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <h2 className="text-xl font-semibold text-gray-900">My Bookings</h2>
                {bookingsLoading ? (
                  <div className="grid grid-cols-1 gap-4">
                    <CardSkeleton />
                    <CardSkeleton />
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings yet</h3>
                    <p className="text-gray-600">Start exploring events and make your first booking!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pagedBookings.map((booking) => (
                      <div key={booking._id} className="border border-gray-200 rounded-lg p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900">{booking.event?.title}</h3>
                            <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                              <span>{booking.event?.dateTime?.start ? new Date(booking.event.dateTime.start).toLocaleDateString() : ''}</span>
                              <span>•</span>
                              <span>{booking.attendees?.length || 0} ticket(s)</span>
                              <span>•</span>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                booking.bookingStatus === 'confirmed' ? 'bg-green-100 text-green-800' :
                                booking.bookingStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                booking.bookingStatus === 'cancelled' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                              }`}>
                                {booking.bookingStatus}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-semibold text-gray-900">${booking.totalAmount?.toFixed?.(2) || booking.totalAmount}</div>
                            <div className="flex space-x-2 mt-2 justify-end">
                              <button className="btn btn-ghost btn-sm">
                                <Eye className="w-4 h-4 mr-1" />
                                View
                              </button>
                              {booking.receiptUrl && (
                                <a href={booking.receiptUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                                  <Download className="w-4 h-4 mr-1" />
                                  Receipt
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {/* Pagination Controls */}
                    {bookings.length > pageSize && (
                      <div className="flex items-center justify-between pt-2">
                        <div className="text-sm text-gray-600">Page {currentPage} of {totalPages}</div>
                        <div className="space-x-2">
                          <button
                            className="btn btn-ghost btn-sm"
                            disabled={currentPage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                          >
                            Previous
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            disabled={currentPage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Favorites Tab */}
            {activeTab === 'favorites' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <h2 className="text-xl font-semibold text-gray-900">My Favorites</h2>
                {likedLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CardSkeleton />
                    <CardSkeleton />
                    <CardSkeleton />
                  </div>
                ) : likedEvents.length === 0 ? (
                  <div className="text-center py-12">
                    <Heart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No favorites yet</h3>
                    <p className="text-gray-600">Like some events to see them here.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {likedEvents.map((e) => (
                      <EventMiniCard key={e._id} event={e} />
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Settings Tab */}
            {activeTab === 'settings' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <h2 className="text-xl font-semibold text-gray-900">Account Settings</h2>
                <div className="space-y-6">
                  <div className="border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Notifications</h3>
                    <div className="space-y-4">
                      <label className="flex items-center">
                        <input type="checkbox" className="mr-3" defaultChecked />
                        <span>Email notifications for upcoming events</span>
                      </label>
                      <label className="flex items-center">
                        <input type="checkbox" className="mr-3" defaultChecked />
                        <span>SMS reminders</span>
                      </label>
                      <label className="flex items-center">
                        <input type="checkbox" className="mr-3" />
                        <span>Marketing emails</span>
                      </label>
                    </div>
                  </div>

                  <div className="border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Privacy</h3>
                    <div className="space-y-4">
                      <label className="flex items-center">
                        <input type="checkbox" className="mr-3" defaultChecked />
                        <span>Make my profile public</span>
                      </label>
                      <label className="flex items-center">
                        <input type="checkbox" className="mr-3" />
                        <span>Show my attendance on events</span>
                      </label>
                    </div>
                  </div>

                  <div className="border border-red-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-red-900 mb-4">Danger Zone</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Once you delete your account, there is no going back. Please be certain.
                    </p>
                    <button className="btn btn-danger">Delete Account</button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
