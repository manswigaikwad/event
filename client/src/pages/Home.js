import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from 'react-query';
import { 
  Calendar, 
  Users, 
  MapPin, 
  ArrowRight,
  Music,
  Briefcase,
  GraduationCap,
  Heart,
  Trophy,
  Camera,
  Coffee,
  Gamepad2
} from 'lucide-react';
import api from '../lib/api';

const Home = () => {
  // Fetch featured events
  const { data: featuredEvents } = useQuery(
    'featuredEvents',
    () => api.get('/events/featured/list').then(res => res.data.events),
    { staleTime: 5 * 60 * 1000 }
  );

  // Note: Upcoming events query removed to avoid unused variable warnings

  const categories = [
    { name: 'Concerts', icon: Music, color: 'from-purple-500 to-pink-500', count: '150+' },
    { name: 'Conferences', icon: Briefcase, color: 'from-blue-500 to-cyan-500', count: '80+' },
    { name: 'Workshops', icon: GraduationCap, color: 'from-green-500 to-emerald-500', count: '200+' },
    { name: 'Festivals', icon: Heart, color: 'from-red-500 to-orange-500', count: '45+' },
    { name: 'Sports', icon: Trophy, color: 'from-yellow-500 to-amber-500', count: '120+' },
    { name: 'Exhibitions', icon: Camera, color: 'from-indigo-500 to-purple-500', count: '90+' },
    { name: 'Networking', icon: Coffee, color: 'from-teal-500 to-green-500', count: '60+' },
    { name: 'Gaming', icon: Gamepad2, color: 'from-pink-500 to-rose-500', count: '30+' },
  ];

  const stats = [
    { number: '10K+', label: 'Events Hosted' },
    { number: '50K+', label: 'Happy Attendees' },
    { number: '500+', label: 'Event Organizers' },
    { number: '25+', label: 'Cities Covered' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-bg"></div>
        <div className="absolute inset-0 bg-hero-pattern opacity-10"></div>
        
        <div className="hero-content">
          <motion.h1 
            className="hero-title"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            Discover Amazing Events
          </motion.h1>
          
          <motion.p 
            className="hero-subtitle"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            Connect with like-minded people and create unforgettable memories at events that inspire you
          </motion.p>
          
          <motion.div 
            className="flex flex-col sm:flex-row gap-4 justify-center"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <Link to="/events" className="btn btn-xl bg-white text-primary-600 hover:bg-gray-50 shadow-large">
              Explore Events
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
            <Link to="/register" className="btn btn-xl btn-outline border-white text-white hover:bg-white hover:text-primary-600">
              Join as Organizer
            </Link>
          </motion.div>
        </div>

        {/* Floating Cards */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            className="floating-card absolute top-20 left-10 w-20 h-20 bg-white/20 rounded-xl backdrop-blur-sm"
            animate={{ y: [0, -20, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
          <motion.div
            className="floating-card absolute top-40 right-20 w-16 h-16 bg-white/20 rounded-full backdrop-blur-sm"
            animate={{ y: [0, 20, 0] }}
            transition={{ duration: 3, repeat: Infinity, delay: 1 }}
          />
          <motion.div
            className="floating-card absolute bottom-40 left-20 w-12 h-12 bg-white/20 rounded-lg backdrop-blur-sm"
            animate={{ y: [0, -15, 0] }}
            transition={{ duration: 5, repeat: Infinity, delay: 2 }}
          />
        </div>
      </section>

      {/* Stats Section */}
      <section className="section-padding bg-white">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                className="stats-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <div className="stats-number">{stat.number}</div>
                <div className="stats-label">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="section-padding bg-gray-50">
        <div className="container-custom">
          <div className="text-center mb-16">
            <motion.h2 
              className="text-4xl md:text-5xl font-bold font-display text-gray-900 mb-4"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              Event Categories
            </motion.h2>
            <motion.p 
              className="text-xl text-gray-600 max-w-2xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              viewport={{ once: true }}
            >
              Find events that match your interests and passions
            </motion.p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {categories.map((category, index) => (
              <motion.div
                key={category.name}
                className="category-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <div className={`category-icon bg-gradient-to-br ${category.color} text-white rounded-2xl p-4 mb-4 mx-auto`}>
                  <category.icon className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{category.name}</h3>
                <p className="text-sm text-gray-600">{category.count} events</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Events Section */}
      {featuredEvents && featuredEvents.length > 0 && (
        <section className="section-padding bg-white">
          <div className="container-custom">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2 className="text-4xl font-bold font-display text-gray-900 mb-2">
                  Featured Events
                </h2>
                <p className="text-gray-600">Don't miss these amazing events</p>
              </div>
              <Link to="/events" className="btn btn-outline">
                View All Events
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredEvents.slice(0, 6).map((event, index) => (
                <motion.div
                  key={event._id}
                  className="event-card"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  viewport={{ once: true }}
                >
                  <Link to={`/events/${event._id}`}>
                    <div className="relative overflow-hidden">
                      <img
                        src={event.images.featured}
                        alt={event.title}
                        className="event-card-image"
                      />
                      <div className="absolute top-4 left-4">
                        <span className="badge badge-primary">Featured</span>
                      </div>
                      {event.pricing.type === 'free' && (
                        <div className="absolute top-4 right-4">
                          <span className="badge badge-accent">Free</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="event-card-content">
                      <h3 className="event-card-title">{event.title}</h3>
                      
                      <div className="event-card-meta">
                        <Calendar className="w-4 h-4 mr-1" />
                        <span>{new Date(event.dateTime.start).toLocaleDateString()}</span>
                      </div>
                      
                      <div className="event-card-meta">
                        <MapPin className="w-4 h-4 mr-1" />
                        <span>{event.venue.name}, {event.venue.address.city}</span>
                      </div>
                      
                      <div className="flex items-center justify-between mt-4">
                        <div className="event-card-price">
                          {event.pricing.type === 'free' ? 'Free' : `$${event.pricing.amount}`}
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Users className="w-4 h-4 mr-1" />
                          <span>{event.registrationSettings.currentAttendees} attending</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="section-padding gradient-bg">
        <div className="container-custom text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto"
          >
            <h2 className="text-4xl md:text-5xl font-bold font-display text-white mb-6">
              Ready to Create Your Event?
            </h2>
            <p className="text-xl text-white/90 mb-8">
              Join thousands of organizers who trust EventHub to bring their events to life
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/organize" className="btn btn-xl bg-white text-primary-600 hover:bg-gray-50">
                Start Organizing
              </Link>
              <Link to="/events" className="btn btn-xl btn-outline border-white text-white hover:bg-white hover:text-primary-600">
                Browse Events
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Home;
