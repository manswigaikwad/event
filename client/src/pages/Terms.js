import React from 'react';

const Terms = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-display font-semibold text-dark-800 mb-6">Terms and Conditions</h1>
      <p className="text-dark-600 mb-4">
        These Terms and Conditions govern your use of EventHub. By accessing or using our services, you
        agree to be bound by these terms.
      </p>
      <h2 className="text-xl font-semibold mt-6 mb-2">Use of Service</h2>
      <p className="text-dark-600 mb-4">
        You agree not to misuse the service, attempt to access it using a method other than the interface and
        instructions we provide, or engage in any activity that interferes with or disrupts the service.
      </p>
      <h2 className="text-xl font-semibold mt-6 mb-2">Tickets and Refunds</h2>
      <p className="text-dark-600 mb-4">
        Ticket purchases are subject to the refund policies specified on each event. Certain events may allow
        refunds up to 24 hours before the start time.
      </p>
      <h2 className="text-xl font-semibold mt-6 mb-2">Liability</h2>
      <p className="text-dark-600 mb-4">
        EventHub is not responsible for issues arising from third-party venues, organizers, or service
        providers. Our liability is limited to the maximum extent permitted by law.
      </p>
      <p className="text-sm text-gray-500 mt-8">Last updated: {new Date().toLocaleDateString()}</p>
    </div>
  );
};

export default Terms;
