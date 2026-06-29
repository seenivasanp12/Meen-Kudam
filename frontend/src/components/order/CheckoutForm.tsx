import React, { useState } from 'react';
import { MapPin, CreditCard, Smartphone, Banknote } from 'lucide-react';
import { Button } from '../ui/Button';

interface CheckoutFormData {
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  payment: 'cash' | 'upi' | 'card';
}

interface CheckoutFormProps {
  onSubmit: (data: CheckoutFormData) => void;
  loading?: boolean;
}

const paymentOptions = [
  { id: 'upi', label: 'UPI / QR', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'cash', label: 'Cash on Delivery', icon: Banknote },
] as const;

export const CheckoutForm: React.FC<CheckoutFormProps> = ({ onSubmit, loading }) => {
  const [form, setForm] = useState<CheckoutFormData>({
    name: '',
    phone: '',
    address: '',
    city: 'Nagercoil',
    pincode: '',
    payment: 'upi',
  });

  const handle = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  const input = 'w-full bg-charcoal-600 border border-charcoal-400 text-cream placeholder-cream/30 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-gold/60 transition-colors';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Delivery details */}
      <div className="bg-charcoal-700 border border-charcoal-500 rounded-2xl p-5">
        <h3 className="text-cream font-semibold mb-4 flex items-center gap-2">
          <MapPin size={18} className="text-gold" /> Delivery Address
        </h3>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-cream/50 text-xs mb-1 block">Full Name</label>
              <input name="name" value={form.name} onChange={handle} placeholder="Your name" required className={input} />
            </div>
            <div>
              <label className="text-cream/50 text-xs mb-1 block">Phone</label>
              <input name="phone" value={form.phone} onChange={handle} placeholder="+91 XXXXX XXXXX" required pattern="[0-9+\s]{10,14}" className={input} />
            </div>
          </div>
          <div>
            <label className="text-cream/50 text-xs mb-1 block">Address</label>
            <input name="address" value={form.address} onChange={handle} placeholder="Street, landmark…" required className={input} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-cream/50 text-xs mb-1 block">City</label>
              <input name="city" value={form.city} onChange={handle} placeholder="City" required className={input} />
            </div>
            <div>
              <label className="text-cream/50 text-xs mb-1 block">Pincode</label>
              <input name="pincode" value={form.pincode} onChange={handle} placeholder="629XXX" required pattern="[0-9]{6}" maxLength={6} className={input} />
            </div>
          </div>
        </div>
      </div>

      {/* Payment */}
      <div className="bg-charcoal-700 border border-charcoal-500 rounded-2xl p-5">
        <h3 className="text-cream font-semibold mb-4 flex items-center gap-2">
          <CreditCard size={18} className="text-gold" /> Payment Method
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {paymentOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, payment: opt.id }))}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-colors ${
                form.payment === opt.id
                  ? 'border-gold bg-gold/10 text-gold'
                  : 'border-charcoal-500 text-cream/50 hover:border-charcoal-400'
              }`}
            >
              <opt.icon size={22} />
              <span className="text-xs font-medium text-center leading-tight">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <Button type="submit" loading={loading} className="w-full" size="lg">
        Place Order
      </Button>
    </form>
  );
};
