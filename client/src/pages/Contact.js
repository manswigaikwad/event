import React, { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Mail, Phone, User } from 'lucide-react';

const Contact = () => {
  const [balloons, setBalloons] = useState([]);

  const launchConfetti = () => {
    const duration = 1200;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 35, spread: 360, ticks: 80, zIndex: 9999 };

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        return clearInterval(interval);
      }
      const particleCount = 60 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: Math.random() * 0.2 + 0.1, y: 1 } });
      confetti({ ...defaults, particleCount, origin: { x: Math.random() * 0.2 + 0.7, y: 1 } });
    }, 200);
  };

  const launchBalloons = () => {
    // Create 10 balloons with random horizontal positions and colors
    const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'];
    const items = Array.from({ length: 10 }).map((_, i) => ({
      id: `${Date.now()}-${i}`,
      left: Math.random() * 90 + 5, // percent
      color: colors[i % colors.length],
      delay: Math.random() * 0.3,
    }));
    setBalloons(items);
    // Clear after 4 seconds
    setTimeout(() => setBalloons([]), 4000);
  };

  const onSend = () => {
    launchConfetti();
    launchBalloons();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 relative overflow-hidden">
      {/* Balloons Layer */}
      {balloons.map((b) => (
        <motion.div
          key={b.id}
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: -500, opacity: 1 }}
          transition={{ duration: 3.5, ease: 'easeOut', delay: b.delay }}
          className="absolute bottom-0"
          style={{ left: `${b.left}%` }}
          aria-hidden
        >
          <div className="relative flex flex-col items-center">
            <div
              className="w-6 h-8 rounded-full"
              style={{ backgroundColor: b.color, boxShadow: `0 8px 16px ${b.color}33` }}
            />
            <div className="w-px h-8 bg-gray-300/60" />
          </div>
        </motion.div>
      ))}

      <h1 className="text-3xl font-display font-semibold text-dark-800 mb-2">Contact Us</h1>
      <p className="text-dark-600 mb-8">Have questions or feedback? Send us a message and we will get back to you soon.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* Info Card */}
        <div className="md:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-gray-900">Suvarna Jagdale</div>
                <div className="text-xs text-gray-500">Support & Inquiries</div>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <a href="mailto:suvarnajagdale436@gmail.com" className="flex items-center gap-2 text-primary-700 hover:underline">
                <Mail className="w-4 h-4" /> suvarnajagdale436@gmail.com
              </a>
              <a href="tel:+919970759202" className="flex items-center gap-2 text-primary-700 hover:underline">
                <Phone className="w-4 h-4" /> 9970759202
              </a>
            </div>
            <div className="mt-4 text-xs text-gray-500">
              Available Mon–Fri, 9:00–18:00 IST
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="md:col-span-2">
          <form className="grid grid-cols-1 gap-4">
            <input className="border rounded-lg px-4 py-3" placeholder="Your Name" />
            <input className="border rounded-lg px-4 py-3" placeholder="Your Email" />
            <textarea className="border rounded-lg px-4 py-3" placeholder="Your Message" rows={5} />
            <button type="button" onClick={onSend} className="bg-primary-600 hover:bg-primary-700 text-white rounded-lg px-6 py-3 w-fit">Send</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contact;
