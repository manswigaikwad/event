import React from 'react';
import { useQuery } from 'react-query';
import { CheckCircle2, XCircle, Clipboard, ExternalLink, CreditCard, Image as ImageIcon, CalendarPlus } from 'lucide-react';
import api from '../lib/api';
import { Link } from 'react-router-dom';

const Row = ({ ok, label, hint }) => (
  <div className="flex items-start justify-between py-2">
    <div>
      <div className="text-gray-800 font-medium">{label}</div>
      {hint && <div className="text-sm text-gray-500">{hint}</div>}
    </div>
    {ok ? (
      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
    ) : (
      <XCircle className="w-5 h-5 text-rose-600" />
    )}
  </div>
);

export default function StripeSetup() {
  const { data } = useQuery('config-status', async () => {
    const res = await api.get('/config/status');
    return res.data || {};
  }, { staleTime: 60_000 });

  const webhookCmd = 'stripe listen --forward-to localhost:5000/api/payments/webhook';

  const copyCmd = async () => {
    try { await navigator.clipboard.writeText(webhookCmd); } catch (_) {}
  };

  const env = data?.env;
  const mongo = data?.mongo;
  const jwt = data?.jwt;
  const stripeSecret = data?.stripe?.secret;
  const stripeWebhook = data?.stripe?.webhook;
  const aws = data?.aws;

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 space-y-8">
        <div className="card p-6">
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">Stripe & Environment Setup</h1>
          <p className="text-gray-600">Follow these steps to start accepting payments and selling tickets.</p>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Environment checklist</h2>
          <div className="divide-y divide-gray-100">
            <Row ok={Boolean(mongo)} label="MongoDB connection" hint={mongo ? 'Connected' : 'Set MONGODB_URI in backend .env'} />
            <Row ok={Boolean(jwt)} label="JWT secret" hint={jwt ? 'Present' : 'Set JWT_SECRET in backend .env'} />
            <Row ok={Boolean(aws)} label="AWS S3 credentials" hint={aws ? 'Present' : 'Set AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_S3_BUCKET_NAME'} />
            <Row ok={Boolean(stripeSecret)} label="Stripe Secret Key" hint={stripeSecret ? 'Present' : 'Set STRIPE_SECRET_KEY in backend .env'} />
            <Row ok={Boolean(stripeWebhook)} label="Stripe Webhook Secret" hint={stripeWebhook ? 'Present' : 'Set STRIPE_WEBHOOK_SECRET in backend .env'} />
          </div>
          <div className="mt-3 text-sm text-gray-600">Current mode: <span className="font-mono">{env || 'development'}</span></div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Frontend keys</h2>
          <div className="divide-y divide-gray-100">
            <Row ok={Boolean(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY)} label="REACT_APP_STRIPE_PUBLISHABLE_KEY" hint={process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY ? 'Present' : 'Add to client/.env and restart'} />
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Stripe webhook (local testing)</h2>
          <p className="text-gray-600 mb-3">Run this command in a terminal to enable automatic booking updates and receipt generation after payment.</p>
          <div className="flex items-center gap-2 bg-gray-50 border rounded-lg px-3 py-2">
            <code className="text-sm font-mono text-gray-800 whitespace-pre-wrap">{webhookCmd}</code>
            <button onClick={copyCmd} className="btn btn-ghost btn-sm ml-auto" title="Copy">
              <Clipboard className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">Then copy the output webhook secret and set <span className="font-mono">STRIPE_WEBHOOK_SECRET</span> in backend .env.</p>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Guided setup</h2>
          <ol className="list-decimal pl-6 space-y-3 text-gray-800">
            <li className="flex items-start gap-3">
              <div className="mt-0.5"><CalendarPlus className="w-4 h-4 text-primary-600" /></div>
              <div>
                <div className="font-medium">Create your event</div>
                <div className="text-sm text-gray-600">Go to Create Event and fill details (title, venue, dates, capacity).</div>
                <Link to="/events/create" className="btn btn-primary btn-sm mt-2 inline-flex items-center"><ExternalLink className="w-4 h-4 mr-1"/>Create Event</Link>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5"><ImageIcon className="w-4 h-4 text-primary-600" /></div>
              <div>
                <div className="font-medium">Upload images</div>
                <div className="text-sm text-gray-600">After creating, you’ll be redirected to upload a featured image and 2–3 gallery images.</div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5"><CreditCard className="w-4 h-4 text-primary-600" /></div>
              <div>
                <div className="font-medium">Enable payments</div>
                <div className="text-sm text-gray-600">Set pricing to Paid in Create Event and ensure Stripe keys are set. Use test cards like 4242 4242 4242 4242.</div>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
