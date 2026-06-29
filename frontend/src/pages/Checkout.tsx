import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, MapPin, Clock, Tag, CheckCircle,
  Smartphone, Banknote, ChevronRight, Loader2, X, Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useCartStore }  from '../store/cartStore';
import { useUserStore }  from '../store/userStore';
import { useCart }       from '../hooks/useCart';
import { api }           from '../utils/api';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '../utils/timeUtils';

// ─── Constants ────────────────────────────────────────────────────────────────
const COD_FEE = 10;

const COUPONS: Record<string, { type: 'percent' | 'flat'; value: number; label: string }> = {
  MEEN20:  { type: 'percent', value: 20, label: '20% off your order' },
  FIRST50: { type: 'flat',    value: 50, label: '₹50 off your first order' },
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface AddressForm {
  fullName:    string;
  phone:       string;
  flatNo:      string;
  street:      string;
  landmark:    string;
  pincode:     string;
  city:        string;
  saveAddress: boolean;
}

interface AppliedCoupon {
  code:     string;
  label:    string;
  discount: number;
}

interface DeliverySlot {
  day:   'Today' | 'Tomorrow';
  label: string;
  value: string;
}

// Razorpay types
declare global {
  interface Window {
    Razorpay: new (opts: Record<string, unknown>) => { open(): void };
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function generateSlots(): DeliverySlot[] {
  const now    = new Date();
  const slots: DeliverySlot[] = [];

  // Today: earliest = now + 45 min, rounded up to next 30-min boundary
  const earliest = new Date(now.getTime() + 45 * 60_000);
  earliest.setMinutes(Math.ceil(earliest.getMinutes() / 30) * 30, 0, 0);
  const todayClose = new Date(now);
  todayClose.setHours(22, 30, 0, 0); // 10:30 PM

  for (const t = new Date(earliest); t <= todayClose; t.setMinutes(t.getMinutes() + 30)) {
    slots.push({
      day:   'Today',
      value: t.toISOString(),
      label: t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
    });
  }

  // Tomorrow: 6 AM to 10:30 PM
  const tmw = new Date(now);
  tmw.setDate(tmw.getDate() + 1);
  const tmwStart = new Date(tmw); tmwStart.setHours(6, 0, 0, 0);
  const tmwClose = new Date(tmw); tmwClose.setHours(22, 30, 0, 0);

  for (const t = new Date(tmwStart); t <= tmwClose; t.setMinutes(t.getMinutes() + 30)) {
    slots.push({
      day:   'Tomorrow',
      value: t.toISOString(),
      label: t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
    });
  }

  return slots;
}

async function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return true;
  return new Promise(resolve => {
    const s = document.createElement('script');
    s.src     = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload  = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

// ─── Step indicator ───────────────────────────────────────────────────────────
const STEPS = ['Delivery', 'Review', 'Payment'] as const;

function StepBar({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-0 mb-8">
      {STEPS.map((label, i) => {
        const idx   = i + 1;
        const done  = idx < step;
        const active= idx === step;
        return (
          <React.Fragment key={label}>
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                done   ? 'bg-amber-500 border-amber-500 text-zinc-900'   :
                active ? 'bg-zinc-900 border-amber-500 text-amber-400'  :
                         'bg-zinc-900 border-zinc-700 text-zinc-600'
              }`}>
                {done ? <CheckCircle size={16} /> : idx}
              </div>
              <span className={`text-[10px] font-medium ${active ? 'text-amber-400' : done ? 'text-zinc-400' : 'text-zinc-600'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mb-4 transition-colors ${done ? 'bg-amber-500' : 'bg-zinc-800'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Step 1: Delivery ─────────────────────────────────────────────────────────
interface Step1Props {
  addressForm:     AddressForm;
  setAddressForm:  React.Dispatch<React.SetStateAction<AddressForm>>;
  selectedAddrId:  string;
  setSelectedAddrId: (v: string) => void;
  deliveryType:    'asap' | 'scheduled';
  setDeliveryType: (v: 'asap' | 'scheduled') => void;
  scheduledSlot:   string;
  setScheduledSlot:(v: string) => void;
  onNext:          () => void;
}

const EMPTY_FORM: AddressForm = {
  fullName: '', phone: '', flatNo: '', street: '',
  landmark: '', pincode: '', city: '', saveAddress: false,
};

const DeliveryStep: React.FC<Step1Props> = ({
  addressForm, setAddressForm, selectedAddrId, setSelectedAddrId,
  deliveryType, setDeliveryType, scheduledSlot, setScheduledSlot, onNext,
}) => {
  const { user }          = useUserStore();
  const [cityLoading, setCityLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<AddressForm>>({});
  const slots = useRef(generateSlots()).current;
  const hasSaved = (user?.addresses.length ?? 0) > 0;

  // Auto-fetch city when pincode reaches 6 digits
  useEffect(() => {
    const pin = addressForm.pincode;
    if (pin.length !== 6 || selectedAddrId !== 'new') return;
    setCityLoading(true);
    fetch(`https://api.postalpincode.in/pincode/${pin}`)
      .then(r => r.json())
      .then(data => {
        const po = data?.[0]?.PostOffice?.[0];
        if (po) setAddressForm(f => ({ ...f, city: po.District }));
      })
      .catch(() => {})
      .finally(() => setCityLoading(false));
  }, [addressForm.pincode, selectedAddrId, setAddressForm]);

  const validate = () => {
    if (selectedAddrId !== 'new') return true;
    const e: Partial<AddressForm> = {};
    if (!addressForm.fullName.trim()) e.fullName = 'Required';
    if (!/^[6-9]\d{9}$/.test(addressForm.phone)) e.phone = 'Enter valid 10-digit mobile';
    if (!addressForm.flatNo.trim())  e.flatNo   = 'Required';
    if (!addressForm.street.trim())  e.street   = 'Required';
    if (!/^\d{6}$/.test(addressForm.pincode)) e.pincode = 'Enter 6-digit pincode';
    if (!addressForm.city.trim())    e.city     = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (!validate()) return;
    if (deliveryType === 'scheduled' && !scheduledSlot) {
      toast.error('Please select a delivery time slot');
      return;
    }
    onNext();
  };

  const field = 'w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 transition-colors';
  const err   = (k: keyof AddressForm) => errors[k]
    ? <p className="text-red-400 text-xs mt-1">{errors[k]}</p> : null;

  // Group tomorrow slots separately
  const todaySlots    = slots.filter(s => s.day === 'Today');
  const tomorrowSlots = slots.filter(s => s.day === 'Tomorrow');

  return (
    <div className="space-y-6">
      {/* Saved addresses */}
      <section>
        <h3 className="text-zinc-300 text-sm font-semibold mb-3 flex items-center gap-2">
          <MapPin size={15} className="text-amber-400" /> Deliver to
        </h3>

        <div className="space-y-2">
          {hasSaved && user!.addresses.map(addr => (
            <button
              key={addr.id}
              type="button"
              onClick={() => setSelectedAddrId(addr.id)}
              className={`w-full text-left p-4 rounded-xl border transition-all ${
                selectedAddrId === addr.id
                  ? 'border-amber-500/60 bg-amber-500/5'
                  : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-zinc-200 text-sm font-medium flex items-center gap-1.5">
                    {addr.label}
                    {addr.isDefault && (
                      <span className="text-[10px] bg-amber-500/15 text-amber-400 px-1.5 py-0.5 rounded-md">Default</span>
                    )}
                  </p>
                  <p className="text-zinc-500 text-xs mt-0.5 leading-relaxed">
                    {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city} – {addr.pincode}
                  </p>
                </div>
                <div className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                  selectedAddrId === addr.id ? 'border-amber-500' : 'border-zinc-600'
                }`}>
                  {selectedAddrId === addr.id && <div className="w-2 h-2 rounded-full bg-amber-500" />}
                </div>
              </div>
            </button>
          ))}

          {/* Add new address */}
          <button
            type="button"
            onClick={() => setSelectedAddrId('new')}
            className={`w-full text-left p-4 rounded-xl border transition-all ${
              selectedAddrId === 'new'
                ? 'border-amber-500/60 bg-amber-500/5'
                : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-zinc-300 text-sm flex items-center gap-2">
                <Plus size={14} className="text-amber-400" /> Add new address
              </span>
              <div className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                selectedAddrId === 'new' ? 'border-amber-500' : 'border-zinc-600'
              }`}>
                {selectedAddrId === 'new' && <div className="w-2 h-2 rounded-full bg-amber-500" />}
              </div>
            </div>
          </button>
        </div>

        {/* New address form */}
        {selectedAddrId === 'new' && (
          <div className="mt-4 p-4 bg-zinc-900/40 border border-zinc-800 rounded-2xl space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  className={field}
                  placeholder="Full name *"
                  value={addressForm.fullName}
                  onChange={e => setAddressForm(f => ({ ...f, fullName: e.target.value }))}
                />
                {err('fullName')}
              </div>
              <div>
                <input
                  className={field}
                  placeholder="Mobile number *"
                  inputMode="numeric"
                  maxLength={10}
                  value={addressForm.phone}
                  onChange={e => setAddressForm(f => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0,10) }))}
                />
                {err('phone')}
              </div>
            </div>
            <div>
              <input
                className={field}
                placeholder="Flat / House no., Building name *"
                value={addressForm.flatNo}
                onChange={e => setAddressForm(f => ({ ...f, flatNo: e.target.value }))}
              />
              {err('flatNo')}
            </div>
            <div>
              <input
                className={field}
                placeholder="Street / Colony / Area *"
                value={addressForm.street}
                onChange={e => setAddressForm(f => ({ ...f, street: e.target.value }))}
              />
              {err('street')}
            </div>
            <div>
              <input
                className={field}
                placeholder="Landmark (optional)"
                value={addressForm.landmark}
                onChange={e => setAddressForm(f => ({ ...f, landmark: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  className={field}
                  placeholder="Pincode *"
                  inputMode="numeric"
                  maxLength={6}
                  value={addressForm.pincode}
                  onChange={e => setAddressForm(f => ({ ...f, pincode: e.target.value.replace(/\D/g, '').slice(0,6) }))}
                />
                {err('pincode')}
              </div>
              <div className="relative">
                <input
                  className={field}
                  placeholder="City *"
                  value={addressForm.city}
                  onChange={e => setAddressForm(f => ({ ...f, city: e.target.value }))}
                />
                {cityLoading && (
                  <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-zinc-500" />
                )}
                {err('city')}
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-zinc-400 text-sm cursor-pointer select-none">
              <input
                type="checkbox"
                checked={addressForm.saveAddress}
                onChange={e => setAddressForm(f => ({ ...f, saveAddress: e.target.checked }))}
                className="w-4 h-4 accent-amber-500 rounded"
              />
              Save this address for future orders
            </label>
          </div>
        )}
      </section>

      {/* Delivery time */}
      <section>
        <h3 className="text-zinc-300 text-sm font-semibold mb-3 flex items-center gap-2">
          <Clock size={15} className="text-amber-400" /> Delivery time
        </h3>

        <div className="grid grid-cols-2 gap-3 mb-3">
          {(['asap', 'scheduled'] as const).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setDeliveryType(t)}
              className={`p-4 rounded-xl border text-left transition-all ${
                deliveryType === t
                  ? 'border-amber-500/60 bg-amber-500/5'
                  : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
              }`}
            >
              <p className="text-zinc-200 text-sm font-medium">
                {t === 'asap' ? '⚡ ASAP' : '🗓 Schedule'}
              </p>
              <p className="text-zinc-500 text-xs mt-0.5">
                {t === 'asap' ? '30–45 min' : 'Choose a time'}
              </p>
            </button>
          ))}
        </div>

        {deliveryType === 'scheduled' && (
          <div className="space-y-3">
            {/* Today slots */}
            {todaySlots.length > 0 && (
              <div>
                <p className="text-zinc-500 text-xs font-medium mb-2 uppercase tracking-wider">Today</p>
                <div className="flex gap-2 flex-wrap">
                  {todaySlots.map(s => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setScheduledSlot(s.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                        scheduledSlot === s.value
                          ? 'bg-amber-500 text-zinc-900 border-amber-500'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Tomorrow slots */}
            <div>
              <p className="text-zinc-500 text-xs font-medium mb-2 uppercase tracking-wider">Tomorrow</p>
              <div className="flex gap-2 flex-wrap">
                {tomorrowSlots.map(s => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setScheduledSlot(s.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      scheduledSlot === s.value
                        ? 'bg-amber-500 text-zinc-900 border-amber-500'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:border-zinc-500'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={handleNext}
        className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-400 text-zinc-900 font-bold rounded-xl transition-colors"
      >
        Continue <ArrowRight size={17} />
      </button>
    </div>
  );
};

// ─── Step 2: Review ───────────────────────────────────────────────────────────
interface Step2Props {
  couponCode:      string;
  setCouponCode:   (v: string) => void;
  appliedCoupon:   AppliedCoupon | null;
  setAppliedCoupon:(v: AppliedCoupon | null) => void;
  specialInstructions:    string;
  setSpecialInstructions: (v: string) => void;
  subtotal:    number;
  deliveryFee: number;
  tax:         number;
  onNext: () => void;
  onBack: () => void;
}

const ReviewStep: React.FC<Step2Props> = ({
  couponCode, setCouponCode, appliedCoupon, setAppliedCoupon,
  specialInstructions, setSpecialInstructions,
  subtotal, deliveryFee, tax,
  onNext, onBack,
}) => {
  const { items } = useCartStore();
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = () => {
    const code = couponCode.trim().toUpperCase();
    const def  = COUPONS[code];
    if (!def) { setCouponError('Invalid coupon code'); setAppliedCoupon(null); return; }
    const discount =
      def.type === 'percent' ? Math.round(subtotal * def.value / 100) : Math.min(def.value, subtotal);
    setAppliedCoupon({ code, label: def.label, discount });
    setCouponError('');
    toast.success(`Coupon ${code} applied — ${def.type === 'percent' ? `${def.value}% off` : formatPrice(discount) + ' off'}`);
  };

  const discount   = appliedCoupon?.discount ?? 0;
  const grandTotal = subtotal + deliveryFee + tax - discount;

  return (
    <div className="space-y-6">
      {/* Items */}
      <section>
        <h3 className="text-zinc-300 text-sm font-semibold mb-3">Order Items</h3>
        <div className="space-y-2">
          {items.map(ci => (
            <div key={ci.item.id} className="flex items-center gap-3 p-3 bg-zinc-900/50 border border-zinc-800 rounded-xl">
              <img
                src={ci.item.image}
                alt={ci.item.name}
                className="w-14 h-14 rounded-lg object-cover shrink-0"
                onError={e => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=100'; }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-zinc-200 text-sm font-medium truncate">{ci.item.name}</p>
                <p className="text-zinc-500 text-xs">{ci.item.nameInTamil}</p>
                <p className="text-zinc-500 text-xs mt-0.5">{formatPrice(ci.item.price)} × {ci.quantity}</p>
              </div>
              <span className="text-amber-400 font-semibold text-sm shrink-0">
                {formatPrice(ci.item.price * ci.quantity)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Coupon */}
      <section>
        <h3 className="text-zinc-300 text-sm font-semibold mb-3 flex items-center gap-2">
          <Tag size={15} className="text-amber-400" /> Coupon Code
        </h3>
        {appliedCoupon ? (
          <div className="flex items-center justify-between p-3.5 bg-green-950/40 border border-green-800/40 rounded-xl">
            <div>
              <p className="text-green-400 text-sm font-semibold">{appliedCoupon.code} applied</p>
              <p className="text-green-500/70 text-xs mt-0.5">{appliedCoupon.label}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-green-400 font-bold">-{formatPrice(appliedCoupon.discount)}</span>
              <button type="button" onClick={() => { setAppliedCoupon(null); setCouponCode(''); }}>
                <X size={16} className="text-zinc-500 hover:text-zinc-300 transition-colors" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 transition-colors uppercase"
              placeholder="Enter coupon (try MEEN20)"
              value={couponCode}
              onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              disabled={!couponCode.trim()}
              className="px-4 py-3 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-medium rounded-xl hover:bg-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Apply
            </button>
          </div>
        )}
        {couponError && <p className="text-red-400 text-xs mt-1.5">{couponError}</p>}
      </section>

      {/* Bill breakdown */}
      <section className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 space-y-2.5 text-sm">
        <h3 className="text-zinc-300 font-semibold mb-3">Bill Summary</h3>
        <div className="flex justify-between text-zinc-400">
          <span>Item total</span><span className="text-zinc-200">{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between text-zinc-400">
          <span>Delivery charge</span>
          {deliveryFee === 0
            ? <span className="text-green-400 font-medium">FREE 🎉</span>
            : <span className="text-zinc-200">{formatPrice(deliveryFee)}</span>
          }
        </div>
        <div className="flex justify-between text-zinc-400">
          <span>Taxes &amp; charges (5%)</span><span className="text-zinc-200">{formatPrice(tax)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-green-400">
            <span>Discount ({appliedCoupon?.code})</span><span>-{formatPrice(discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-zinc-100 font-bold text-base pt-2.5 border-t border-zinc-800">
          <span>Grand total</span>
          <span className="text-amber-400">{formatPrice(grandTotal)}</span>
        </div>
        {subtotal < FREE_DELIVERY_THRESHOLD && (
          <p className="text-zinc-600 text-[11px] text-center pt-1">
            Add {formatPrice(FREE_DELIVERY_THRESHOLD - subtotal)} more for free delivery
          </p>
        )}
      </section>

      {/* Special instructions */}
      <section>
        <h3 className="text-zinc-300 text-sm font-semibold mb-2">Special Instructions</h3>
        <textarea
          className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-amber-500/60 transition-colors resize-none"
          rows={3}
          placeholder="Allergies, spice level, special requests…"
          value={specialInstructions}
          onChange={e => setSpecialInstructions(e.target.value)}
          maxLength={500}
        />
        <p className="text-zinc-700 text-xs text-right mt-1">{specialInstructions.length}/500</p>
      </section>

      <div className="flex gap-3">
        <button type="button" onClick={onBack}
          className="flex-1 flex items-center justify-center gap-2 py-3 border border-zinc-700 text-zinc-400 hover:text-zinc-100 hover:border-zinc-500 rounded-xl transition-colors text-sm font-medium">
          <ArrowLeft size={15} /> Back
        </button>
        <button type="button" onClick={onNext}
          className="flex-[2] flex items-center justify-center gap-2 py-3 bg-amber-500 hover:bg-amber-400 text-zinc-900 font-bold rounded-xl transition-colors">
          Continue <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
};

// ─── Step 3: Payment ──────────────────────────────────────────────────────────
interface Step3Props {
  paymentMethod:    'razorpay' | 'cod';
  setPaymentMethod: (v: 'razorpay' | 'cod') => void;
  loading:          boolean;
  loadingText:      string;
  grandTotal:       number;
  onPlace:          () => void;
  onBack:           () => void;
}

const PaymentStep: React.FC<Step3Props> = ({
  paymentMethod, setPaymentMethod, loading, loadingText, grandTotal, onPlace, onBack,
}) => {
  const codTotal = grandTotal + COD_FEE;

  return (
    <div className="space-y-6">
      <section>
        <h3 className="text-zinc-300 text-sm font-semibold mb-3">Choose Payment Method</h3>

        <div className="space-y-3">
          {/* Razorpay */}
          <button
            type="button"
            onClick={() => setPaymentMethod('razorpay')}
            className={`w-full p-4 rounded-xl border text-left transition-all ${
              paymentMethod === 'razorpay'
                ? 'border-amber-500/60 bg-amber-500/5'
                : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-950/60 border border-blue-800/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Smartphone size={18} className="text-blue-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-zinc-200 text-sm font-medium">Pay Online</p>
                    <span className="text-[10px] bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full font-semibold">
                      RECOMMENDED
                    </span>
                  </div>
                  <p className="text-zinc-500 text-xs mt-0.5">UPI · Cards · NetBanking · Wallets</p>
                  <p className="text-zinc-600 text-[11px] mt-1">🔒 Secured by Razorpay</p>
                </div>
              </div>
              <div className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                paymentMethod === 'razorpay' ? 'border-amber-500' : 'border-zinc-600'
              }`}>
                {paymentMethod === 'razorpay' && <div className="w-2 h-2 rounded-full bg-amber-500" />}
              </div>
            </div>
          </button>

          {/* COD */}
          <button
            type="button"
            onClick={() => setPaymentMethod('cod')}
            className={`w-full p-4 rounded-xl border text-left transition-all ${
              paymentMethod === 'cod'
                ? 'border-amber-500/60 bg-amber-500/5'
                : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-950/60 border border-green-800/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Banknote size={18} className="text-green-400" />
                </div>
                <div>
                  <p className="text-zinc-200 text-sm font-medium">Cash on Delivery</p>
                  <p className="text-zinc-500 text-xs mt-0.5">Pay when your order arrives</p>
                  <p className="text-zinc-500 text-xs mt-1">
                    Extra {formatPrice(COD_FEE)} COD charge ·{' '}
                    <span className="text-zinc-300 font-medium">Total: {formatPrice(codTotal)}</span>
                  </p>
                </div>
              </div>
              <div className={`mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                paymentMethod === 'cod' ? 'border-amber-500' : 'border-zinc-600'
              }`}>
                {paymentMethod === 'cod' && <div className="w-2 h-2 rounded-full bg-amber-500" />}
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Total recap */}
      <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl">
        <div className="flex justify-between items-center">
          <span className="text-zinc-400 text-sm">Order total</span>
          <span className="text-amber-400 font-bold text-lg">
            {formatPrice(paymentMethod === 'cod' ? codTotal : grandTotal)}
          </span>
        </div>
        {paymentMethod === 'cod' && (
          <p className="text-zinc-600 text-xs mt-1 text-right">Includes ₹10 COD charge</p>
        )}
      </div>

      <div className="flex gap-3">
        <button type="button" onClick={onBack} disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 py-3 border border-zinc-700 text-zinc-400 hover:text-zinc-100 hover:border-zinc-500 rounded-xl transition-colors text-sm font-medium disabled:opacity-40">
          <ArrowLeft size={15} /> Back
        </button>
        <button type="button" onClick={onPlace} disabled={loading}
          className="flex-[2] flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 disabled:cursor-not-allowed text-zinc-900 font-bold rounded-xl transition-colors">
          {loading ? (
            <><Loader2 size={17} className="animate-spin" /> {loadingText}</>
          ) : (
            <>{paymentMethod === 'razorpay' ? 'Pay Now' : 'Place Order'} <ChevronRight size={17} /></>
          )}
        </button>
      </div>
    </div>
  );
};

// ─── Main Checkout page ───────────────────────────────────────────────────────
export const Checkout: React.FC = () => {
  const navigate                = useNavigate();
  const { items, clearCart }    = useCartStore();
  const { user, isLoggedIn }    = useUserStore();
  const { subtotal, deliveryFee, tax } = useCart();

  const [step, setStep]         = useState<1 | 2 | 3>(1);

  // Step 1 state
  const [selectedAddrId,   setSelectedAddrId]   = useState<string>(() =>
    (user?.addresses.length ?? 0) > 0 ? (user!.addresses.find(a => a.isDefault)?.id ?? user!.addresses[0].id) : 'new'
  );
  const [addressForm,      setAddressForm]      = useState<AddressForm>(EMPTY_FORM);
  const [deliveryType,     setDeliveryType]     = useState<'asap' | 'scheduled'>('asap');
  const [scheduledSlot,    setScheduledSlot]    = useState('');

  // Step 2 state
  const [couponCode,       setCouponCode]       = useState('');
  const [appliedCoupon,    setAppliedCoupon]    = useState<AppliedCoupon | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Step 3 state
  const [paymentMethod,    setPaymentMethod]    = useState<'razorpay' | 'cod'>('razorpay');
  const [loading,          setLoading]          = useState(false);
  const [loadingText,      setLoadingText]      = useState('Placing order…');

  // Ref to pass pending order info into the Razorpay success closure
  const pendingRef = useRef<{ id: string; number: string; total: number; eta: string } | null>(null);

  // Guard: redirect if not logged in or cart empty
  useEffect(() => {
    if (!isLoggedIn) { navigate('/login?redirect=/checkout', { replace: true }); }
  }, [isLoggedIn, navigate]);

  if (!isLoggedIn) return null;

  if (items.length === 0) {
    return (
      <div className="min-h-screen pt-24 flex flex-col items-center justify-center gap-4 text-center px-4">
        <p className="text-zinc-500">Your cart is empty.</p>
        <Link to="/menu" className="text-amber-400 hover:text-amber-300 transition-colors text-sm">
          Browse Menu →
        </Link>
      </div>
    );
  }

  // ── Computed totals ──────────────────────────────────────────────────────────
  const discount   = appliedCoupon?.discount ?? 0;
  const grandTotal = subtotal + deliveryFee + tax - discount;

  // ── Build deliveryAddress payload ────────────────────────────────────────────
  const buildDeliveryAddress = () => {
    if (selectedAddrId !== 'new') {
      const addr = user!.addresses.find(a => a.id === selectedAddrId)!;
      return {
        street:   [addr.line1, addr.line2].filter(Boolean).join(', '),
        city:     addr.city,
        pincode:  addr.pincode,
        landmark: '',
      };
    }
    return {
      street:   `${addressForm.flatNo}, ${addressForm.street}`.trim(),
      city:     addressForm.city,
      pincode:  addressForm.pincode,
      landmark: addressForm.landmark,
    };
  };

  // ── Build items payload ──────────────────────────────────────────────────────
  const buildItems = () => items.map(ci => ({ itemCode: ci.item.id, quantity: ci.quantity }));

  // ── Place order ──────────────────────────────────────────────────────────────
  const handlePlaceOrder = useCallback(async () => {
    setLoading(true);
    setLoadingText('Placing order…');

    const payload = {
      items:          buildItems(),
      deliveryAddress: buildDeliveryAddress(),
      paymentMethod,
      couponCode:     appliedCoupon?.code,
      specialInstructions,
    };

    try {
      const { data } = await api.post('/api/orders', payload);
      const order    = data.data;

      // ── Razorpay flow ──────────────────────────────────────────────────────
      if (paymentMethod === 'razorpay') {
        setLoadingText('Opening payment…');
        const loaded = await loadRazorpay();
        if (!loaded) {
          toast.error('Could not load payment gateway. Please try COD.');
          setLoading(false);
          return;
        }

        // Store order info in ref so the Razorpay handler closure can access it
        pendingRef.current = {
          id:     String(order._id),
          number: order.orderNumber,
          total:  order.totalAmount,
          eta:    order.estimatedDeliveryTime,
        };

        const rzpOptions = {
          key:         import.meta.env.VITE_RAZORPAY_KEY_ID ?? '',
          amount:      Math.round(order.totalAmount * 100),
          currency:    'INR',
          name:        'Meen Kudam',
          description: 'Food Order',
          order_id:    order.razorpayOrderId,
          prefill: {
            name:    user?.name || '',
            contact: user?.phone || '',
          },
          theme: { color: '#D97706' },
          handler: async (response: { razorpay_payment_id: string; razorpay_signature: string }) => {
            const pending = pendingRef.current!;
            try {
              setLoadingText('Confirming payment…');
              await api.post(`/api/orders/${pending.id}/verify-payment`, {
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              clearCart();
              navigate('/order-confirmation', {
                state: {
                  orderId:     pending.id,
                  orderNumber: pending.number,
                  total:       pending.total,
                  eta:         pending.eta,
                },
              });
            } catch {
              toast.error('Payment verified but confirmation failed. Please contact support.');
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => { setLoading(false); },
          },
        };

        new window.Razorpay(rzpOptions as Record<string, unknown>).open();
        // loading stays true until handler or ondismiss fires
        return;
      }

      // ── COD flow ───────────────────────────────────────────────────────────
      clearCart();
      navigate('/order-confirmation', {
        state: {
          orderId:     String(order._id),
          orderNumber: order.orderNumber,
          total:       order.totalAmount,
          eta:         order.estimatedDeliveryTime,
        },
      });
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message
        ?? 'Failed to place order. Please try again.';
      toast.error(msg);
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethod, appliedCoupon, specialInstructions, items, user, selectedAddrId, addressForm]);

  return (
    <div className="min-h-screen pt-20 pb-20 px-4 bg-zinc-950">
      <div className="max-w-xl mx-auto pt-8">

        {/* Header */}
        <div className="mb-6">
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-zinc-500 hover:text-zinc-300 text-sm mb-4 transition-colors"
          >
            <ArrowLeft size={15} /> Back to menu
          </Link>
          <h1 className="text-3xl font-display font-bold text-zinc-100">Checkout</h1>
        </div>

        {/* Step bar */}
        <StepBar step={step} />

        {/* Step content */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6">
          {step === 1 && (
            <DeliveryStep
              addressForm={addressForm}
              setAddressForm={setAddressForm}
              selectedAddrId={selectedAddrId}
              setSelectedAddrId={setSelectedAddrId}
              deliveryType={deliveryType}
              setDeliveryType={setDeliveryType}
              scheduledSlot={scheduledSlot}
              setScheduledSlot={setScheduledSlot}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && (
            <ReviewStep
              couponCode={couponCode}
              setCouponCode={setCouponCode}
              appliedCoupon={appliedCoupon}
              setAppliedCoupon={setAppliedCoupon}
              specialInstructions={specialInstructions}
              setSpecialInstructions={setSpecialInstructions}
              subtotal={subtotal}
              deliveryFee={deliveryFee}
              tax={tax}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}

          {step === 3 && (
            <PaymentStep
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
              loading={loading}
              loadingText={loadingText}
              grandTotal={grandTotal}
              onPlace={handlePlaceOrder}
              onBack={() => setStep(2)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
