import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CalendarPlus, Image, CreditCard, BarChart3, Settings, ListChecks } from 'lucide-react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';

const Dashboard = () => {
  const navigate = useNavigate();
  const [balloons, setBalloons] = useState([]);

  const launchConfetti = () => {
    const duration = 900;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 35, spread: 360, ticks: 80, zIndex: 9999 };
    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: 0.2, y: 1 } });
      confetti({ ...defaults, particleCount, origin: { x: 0.8, y: 1 } });
    }, 180);
  };

  const launchBalloons = () => {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
    const items = Array.from({ length: 10 }).map((_, i) => ({
      id: `${Date.now()}-${i}`,
      left: Math.random() * 90 + 5,
      color: colors[i % colors.length],
      delay: Math.random() * 0.25,
    }));
    setBalloons(items);
    setTimeout(() => setBalloons([]), 3000);
  };

  const celebrateThenNavigate = (to) => {
    launchConfetti();
    launchBalloons();
    setTimeout(() => navigate(to), 450);
  };
  const { user, isAuthenticated } = useAuth();

  const quickActions = [
    { title: 'Create Event', desc: 'Start a new event in minutes', icon: CalendarPlus, onClick: () => celebrateThenNavigate('/events/create') },
    { title: 'My Events', desc: 'Manage drafts and published events', icon: ListChecks, onClick: () => celebrateThenNavigate('/dashboard') },
    { title: 'Image Library', desc: 'Upload and manage event images', icon: Image, onClick: () => celebrateThenNavigate('/dashboard') },
    { title: 'Payouts', desc: 'Connect Stripe and view payouts', icon: CreditCard, onClick: () => celebrateThenNavigate('/stripe-setup') },
    { title: 'Analytics', desc: 'Track views, conversions and sales', icon: BarChart3, onClick: () => celebrateThenNavigate('/dashboard') },
    { title: 'Settings', desc: 'Profile, notifications and team', icon: Settings, onClick: () => celebrateThenNavigate('/profile') },
  ];

  return (
    <div className="min-h-screen bg-gray-50 py-12 relative overflow-hidden">
      {/* Balloons Layer */}
      {balloons.map((b) => (
        <motion.div
          key={b.id}
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: -480, opacity: 1 }}
          transition={{ duration: 3.0, ease: 'easeOut', delay: b.delay }}
          className="absolute bottom-0"
          style={{ left: `${b.left}%` }}
          aria-hidden
        >
          <div className="relative flex flex-col items-center">
            <div className="w-6 h-8 rounded-full" style={{ backgroundColor: b.color, boxShadow: `0 8px 16px ${b.color}33` }} />
            <div className="w-px h-8 bg-gray-300/60" />
          </div>
        </motion.div>
      ))}
      <div className="max-w-6xl mx-auto px-4 space-y-8">
        <div className="card p-8">
          <h1 className="text-3xl font-display font-semibold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600 mb-4">
            {isAuthenticated && user ? (
              <>Welcome back, <span className="font-medium">{user.firstName}</span>. Here are your organizer tools.</>
            ) : (
              <>Welcome to your dashboard. Sign in to access organizer tools.</>
            )}
          </p>

          {!isAuthenticated && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <p className="text-sm text-gray-700 mb-2 font-semibold">Use demo organizer:</p>
              <div className="text-sm text-gray-700">
                <div className="flex items-center justify-between"><span className="font-mono">Email</span><span className="font-mono">demo.organizer@eventhub.io</span></div>
                <div className="flex items-center justify-between"><span className="font-mono">Password</span><span className="font-mono">Password123!</span></div>
              </div>
              <div className="mt-3">
                <Link to="/login" className="btn btn-sm btn-primary">Go to Login</Link>
              </div>
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {quickActions.map((a) => (
            <button
              key={a.title}
              onClick={a.onClick}
              className="bg-white rounded-2xl p-6 text-left shadow-card hover:shadow-card-lg transition-shadow border border-gray-100"
            >
              <div className="w-12 h-12 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center mb-4">
                <a.icon className="w-6 h-6" />
              </div>
              <div className="text-lg font-semibold text-gray-900">{a.title}</div>
              <div className="text-gray-600 text-sm">{a.desc}</div>
            </button>
          ))}
        </div>

        <div className="card p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Tips to get started</h2>
          <ul className="list-disc pl-6 text-gray-700 space-y-1">
            <li>Use "Create Event" to open the guided setup.</li>
            <li>Upload a featured image and 2–3 gallery images for best results.</li>
            <li>Set pricing and enable Stripe to start accepting payments. See <a className="text-primary-600 underline" href="/stripe-setup">Stripe Setup</a>.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
