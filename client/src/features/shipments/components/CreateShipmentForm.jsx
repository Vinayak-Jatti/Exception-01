import { useState } from 'react';
import { createShipment } from '../api.js';

const INPUT_CLASS =
  'min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none';

/**
 * Inline shipment creation card shown only when user holds `shipment:create`.
 */
export function CreateShipmentForm({ onCreated, onCancel }) {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [origin, setOrigin] = useState('Whitefield Hub, Bengaluru, KA');
  const [destination, setDestination] = useState('Mysuru, Karnataka');
  const [carrier, setCarrier] = useState('Namma Bengaluru Express');
  const [product, setProduct] = useState('Dunder Copy Paper A4 (Case)');
  const [quantity, setQuantity] = useState('50');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (trackingNumber.trim().length < 3 || origin.trim().length < 2 || destination.trim().length < 2) {
      setError('Tracking number (min 3 chars), origin, and destination are required.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await createShipment({
        trackingNumber: trackingNumber.trim().toUpperCase(),
        origin: origin.trim(),
        destination: destination.trim(),
        carrier: carrier.trim(),
        product: product.trim() || null,
        quantity: quantity ? Number(quantity) : null,
      });
      onCreated();
    } catch (err) {
      setError(err.message || 'Failed to create shipment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-fade-slide-up space-y-4 rounded-xl border border-neutral-200 bg-white p-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-neutral-950">Dispatch New Shipment</h2>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-lg px-2.5 text-xs font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
        >
          Cancel
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="new-tracking" className="mb-1 block text-xs text-neutral-600">Tracking #</label>
          <input id="new-tracking" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="DM-2050" className={INPUT_CLASS} />
        </div>
        <div>
          <label htmlFor="new-origin" className="mb-1 block text-xs text-neutral-600">Origin</label>
          <input id="new-origin" value={origin} onChange={(e) => setOrigin(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div>
          <label htmlFor="new-dest" className="mb-1 block text-xs text-neutral-600">Destination</label>
          <input id="new-dest" value={destination} onChange={(e) => setDestination(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div>
          <label htmlFor="new-carrier" className="mb-1 block text-xs text-neutral-600">Carrier</label>
          <input id="new-carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div>
          <label htmlFor="new-product" className="mb-1 block text-xs text-neutral-600">Product</label>
          <input id="new-product" value={product} onChange={(e) => setProduct(e.target.value)} className={INPUT_CLASS} />
        </div>
        <div>
          <label htmlFor="new-qty" className="mb-1 block text-xs text-neutral-600">Quantity</label>
          <input id="new-qty" type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={INPUT_CLASS} />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 items-center rounded-xl bg-neutral-950 px-4 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {submitting ? 'Creating…' : 'Create Shipment'}
        </button>
      </div>
    </form>
  );
}
