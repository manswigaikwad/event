import React from 'react';

const Privacy = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-display font-semibold text-dark-800 mb-6">Privacy Policy</h1>
      <p className="text-dark-600 mb-4">
        Your privacy is important to us. This policy explains what data we collect, how we use it, and your
        rights regarding your personal data when using EventHub.
      </p>
      <h2 className="text-xl font-semibold mt-6 mb-2">Data We Collect</h2>
      <p className="text-dark-600 mb-4">
        We collect information you provide (such as name, email, and phone), and usage information to improve
        our services.
      </p>
      <h2 className="text-xl font-semibold mt-6 mb-2">How We Use Data</h2>
      <p className="text-dark-600 mb-4">
        We use your data to operate and improve EventHub, process bookings and payments, and communicate with
        you about your account and events.
      </p>
      <h2 className="text-xl font-semibold mt-6 mb-2">Your Rights</h2>
      <p className="text-dark-600 mb-4">
        You may request access, correction, or deletion of your personal data. Contact us for any privacy
        inquiries.
      </p>
      <p className="text-sm text-gray-500 mt-8">Last updated: {new Date().toLocaleDateString()}</p>
    </div>
  );
};

export default Privacy;
