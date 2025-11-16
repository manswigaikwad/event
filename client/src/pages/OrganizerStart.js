import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Shield, CreditCard, Image, Users, BarChart3 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';
import toast from 'react-hot-toast';

const features = [
  {
    title: 'Simple Event Creation',
    desc: 'Create events in minutes with a guided, multi‑step form.',
    icon: CheckCircle2,
  },
  {
    title: 'Secure Payments',
    desc: 'Accept payments with Stripe. Automatic receipts and invoices.',
    icon: CreditCard,
  },
  {
    title: 'Image Hosting',
    desc: 'Upload featured and gallery images—optimized and stored on S3.',
    icon: Image,
  },
  {
    title: 'Attendee Management',
    desc: 'Track registrations, issue tickets and QR codes, manage check‑ins.',
    icon: Users,
  },
  {
    title: 'Analytics',
    desc: 'Monitor views, conversions and sales with real‑time insights.',
    icon: BarChart3,
  },
  {
    title: 'Enterprise‑grade Security',
    desc: 'JWT auth, rate limiting and best‑practice hardening out of the box.',
    icon: Shield,
  },
];

export default function OrganizerStart() {
  const navigate = useNavigate();
  const { isAuthenticated, user, setUser } = useAuth();

  const primaryCta = () => {
    if (!isAuthenticated) return navigate('/login');
    // If authenticated, prefer dashboard or event creation flow
    return navigate('/dashboard');
  };

  const becomeOrganizer = async () => {
    if (!isAuthenticated) return navigate('/login');
    try {
      const res = await api.post('/organizers', {});
      // Upgrade local user state
      setUser((prev) => ({ ...(prev || {}), role: 'organizer' }));
      toast.success('Organizer profile ready!');
      navigate('/events/create');
    } catch (e) {
      toast.error(e.message || 'Failed to enable organizer');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="section-padding bg-white">
        <div className="container-custom text-center max-w-4xl mx-auto">
          <motion.h1
            className="text-4xl md:text-5xl font-bold font-display text-gray-900 mb-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            Start Organizing with EventHub
          </motion.h1>
          <motion.p
            className="text-lg text-gray-600 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            Launch your next concert, workshop or conference with built‑in payments, analytics and attendee tools.
          </motion.p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={primaryCta} className="btn btn-xl bg-primary-600 text-white hover:bg-primary-700">
              {isAuthenticated ? 'Go to Dashboard' : 'Login to Continue'}
            </button>
            {isAuthenticated && user?.role !== 'organizer' && (
              <button onClick={becomeOrganizer} className="btn btn-xl btn-outline">
                Become an organizer
              </button>
            )}
            <button onClick={() => navigate('/events')} className="btn btn-xl btn-outline">
              Browse Events
            </button>
          </div>

          {!isAuthenticated && (
            <div className="mt-6 text-left max-w-xl mx-auto bg-gray-50 border border-gray-200 rounded-xl p-4">
              <p className="text-sm text-gray-700 mb-2 font-semibold">Use demo organizer:</p>
              <div className="text-sm text-gray-700">
                <div className="flex items-center justify-between">
                  <span className="font-mono">Email</span>
                  <span className="font-mono">demo.organizer@eventhub.io</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono">Password</span>
                  <span className="font-mono">Password123!</span>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-3">Tip: Click "Create Your Organizer Account" to sign up, or go to Login and use these credentials to test the dashboard.</p>
            </div>
          )}
        </div>
      </section>

      <section className="section-padding">
        <div className="container-custom">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className="bg-white rounded-2xl p-6 shadow-card hover:shadow-card-lg transition-shadow"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
              >
                <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mb-4">
                  <f.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">{f.title}</h3>
                <p className="text-gray-600">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-padding gradient-bg">
        <div className="container-custom text-center max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold font-display text-white mb-4">
            Ready to publish your first event?
          </h2>
          <p className="text-white/90 mb-6">
            It takes just a few minutes. You can edit details, add images and start accepting payments instantly.
          </p>
          <button onClick={primaryCta} className="btn btn-xl bg-white text-primary-600 hover:bg-gray-50">
            {isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}
          </button>
        </div>
      </section>
    </div>
  );
}
