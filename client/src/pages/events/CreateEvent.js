import React from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import api from '../../lib/api';

export default function CreateEvent() {
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      title: '',
      shortDescription: '',
      description: '',
      category: 'workshop',
      venue: { name: '', address: { street: '', city: '', state: '', zipCode: '', country: 'IN' } },
      dateTime: { start: '', end: '' },
      pricing: { type: 'free', amount: 0, currency: 'INR' },
      status: 'draft',
      features: [],
      tags: [],
    }
  });

  const pricingType = watch('pricing.type');

  const onSubmit = async (values) => {
    try {
      // Basic client-side validation for required fields the backend enforces
      if (!values.venue?.address?.street || !values.venue?.address?.state || !values.venue?.address?.zipCode) {
        alert('Please fill Street, State and Zip Code for the venue');
        return;
      }
      const start = new Date(values.dateTime.start);
      const end = new Date(values.dateTime.end);
      if (!(start instanceof Date) || isNaN(start) || !(end instanceof Date) || isNaN(end)) {
        alert('Please provide valid start and end date/time');
        return;
      }
      if (start <= new Date()) {
        alert('Start time must be in the future');
        return;
      }
      if (end <= start) {
        alert('End time must be after start time');
        return;
      }
      // Transform to backend schema shape
      const payload = {
        title: values.title,
        shortDescription: values.shortDescription,
        description: values.description,
        category: values.category,
        venue: {
          name: values.venue.name,
          address: {
            street: values.venue.address.street,
            city: values.venue.address.city,
            state: values.venue.address.state,
            zipCode: values.venue.address.zipCode,
            country: values.venue.address.country || 'IN',
          },
          capacity: Number(values.venue.capacity || 100),
        },
        dateTime: {
          start: new Date(values.dateTime.start),
          end: new Date(values.dateTime.end),
        },
        pricing: {
          type: values.pricing.type,
          amount: values.pricing.type === 'free' ? 0 : Number(values.pricing.amount || 0),
          currency: values.pricing.currency || 'INR',
        },
        // Let backend default the featured image placeholder; no need to send empty required field
        images: {},
        status: values.status,
        features: values.features?.filter(Boolean) || [],
        tags: values.tags?.filter(Boolean) || [],
        registrationSettings: { currentAttendees: 0 },
      };

      const res = await api.post('/events', payload);
      const eventId = res?.data?.event?._id;
      if (eventId) {
        navigate(`/events/${eventId}/upload-images`);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      const status = err?.response?.status;
      const msg = err?.response?.data?.message || err?.message;
      if (status === 403) {
        // Not an organizer: send to organizer info page
        navigate('/organize', { state: { reason: 'not_organizer', from: '/events/create' } });
        return;
      }
      alert(msg || 'Failed to create event');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4">
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">Create Event</h1>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label className="label">Title</label>
              <input className={`input ${errors.title ? 'input-error' : ''}`} {...register('title', { required: 'Title is required' })} placeholder="e.g., React Workshop" />
              {errors.title && <p className="text-danger-600 text-sm mt-1">{errors.title.message}</p>}
            </div>

            <div>
              <label className="label">Short Description</label>
              <input className={`input ${errors.shortDescription ? 'input-error' : ''}`} {...register('shortDescription', { required: 'Short description is required' })} placeholder="One-line summary" />
              {errors.shortDescription && <p className="text-danger-600 text-sm mt-1">{errors.shortDescription.message}</p>}
            </div>

            <div>
              <label className="label">Description</label>
              <textarea className={`textarea ${errors.description ? 'input-error' : ''}`} rows={5} {...register('description', { required: 'Description is required' })} placeholder="Tell attendees about your event" />
              {errors.description && <p className="text-danger-600 text-sm mt-1">{errors.description.message}</p>}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Category</label>
                <select className="select" {...register('category')}>
                  <option value="workshop">Workshop</option>
                  <option value="conference">Conference</option>
                  <option value="concert">Concert</option>
                  <option value="networking">Networking</option>
                  <option value="festival">Festival</option>
                </select>
              </div>
              <div>
                <label className="label">Status</label>
                <select className="select" {...register('status')}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Start</label>
                <input type="datetime-local" className={`input ${errors?.dateTime?.start ? 'input-error' : ''}`} {...register('dateTime.start', { required: 'Start date/time is required' })} />
              </div>
              <div>
                <label className="label">End</label>
                <input type="datetime-local" className={`input ${errors?.dateTime?.end ? 'input-error' : ''}`} {...register('dateTime.end', { required: 'End date/time is required' })} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Venue Name</label>
                <input className={`input ${errors?.venue?.name ? 'input-error' : ''}`} {...register('venue.name', { required: 'Venue name is required' })} placeholder="Venue" />
              </div>
              <div>
                <label className="label">Capacity</label>
                <input className={`input ${errors?.venue?.capacity ? 'input-error' : ''}`} type="number" min="1" {...register('venue.capacity', { required: 'Capacity is required', min: { value: 1, message: 'Capacity must be at least 1' } })} placeholder="100" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">City</label>
                <input className={`input ${errors?.venue?.address?.city ? 'input-error' : ''}`} {...register('venue.address.city', { required: 'City is required' })} placeholder="Bengaluru" />
              </div>
              <div>
                <label className="label">Country</label>
                <input className={`input ${errors?.venue?.address?.country ? 'input-error' : ''}`} {...register('venue.address.country', { required: 'Country is required' })} placeholder="IN" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Street</label>
                <input className={`input ${errors?.venue?.address?.street ? 'input-error' : ''}`} {...register('venue.address.street', { required: 'Street is required' })} placeholder="MG Road" />
              </div>
              <div>
                <label className="label">State</label>
                <input className={`input ${errors?.venue?.address?.state ? 'input-error' : ''}`} {...register('venue.address.state', { required: 'State is required' })} placeholder="Karnataka" />
              </div>
              <div>
                <label className="label">Zip Code</label>
                <input className={`input ${errors?.venue?.address?.zipCode ? 'input-error' : ''}`} {...register('venue.address.zipCode', { required: 'Zip code is required' })} placeholder="560001" />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Pricing Type</label>
                <select className="select" {...register('pricing.type')}>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
              <div>
                <label className="label">Amount</label>
                <input className="input" type="number" min="0" step="1" disabled={pricingType === 'free'} {...register('pricing.amount')} placeholder="0" />
              </div>
              <div>
                <label className="label">Currency</label>
                <input className="input" {...register('pricing.currency')} placeholder="INR" />
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={isSubmitting} className="btn btn-primary">
                {isSubmitting ? 'Creating...' : 'Create Event'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/dashboard')}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
