import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Phone, Shield, ArrowRight, ChevronLeft, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useUserStore } from '../store/userStore';

// ─── SVG fish logo (inline to avoid Navbar import) ───────────────────────────
const FishLogo: React.FC = () => (
  <svg viewBox="0 0 32 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-7 h-6" aria-hidden>
    <path d="M2 5L9 12L2 19L6 14.5L6 9.5L2 5Z" fill="currentColor" />
    <path d="M9 12C9 8.7 11.5 6 16 6C22 6 30 8.5 30 12C30 15.5 22 18 16 18C11.5 18 9 15.3 9 12Z" fill="currentColor" />
    <path d="M15 11C16 8.5 19 8 21 10" stroke="white" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="23" cy="11" r="1.6" fill="white" opacity="0.55" />
    <circle cx="23" cy="11" r="0.7" fill="#09090b" opacity="0.7" />
  </svg>
);

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

// ─── Phone step ───────────────────────────────────────────────────────────────
interface PhoneStepProps {
  onSuccess: (phone: string) => void;
}

const PhoneStep: React.FC<PhoneStepProps> = ({ onSuccess }) => {
  const [phone, setPhone]     = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const validate = (v: string) => {
    if (v.length !== 10) return 'Enter a valid 10-digit mobile number';
    if (!/^[6-9]\d{9}$/.test(v)) return 'Indian mobile numbers start with 6, 7, 8, or 9';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate(phone);
    if (err) { setError(err); return; }

    setLoading(true);
    setError('');
    try {
      await api.post('/api/auth/send-otp', { phone: `+91${phone}` });
      toast.success(`OTP sent to +91 ${phone.slice(0, 5)}XXXXX`);
      onSuccess(phone);
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })
        ?.response?.data?.message ?? 'Failed to send OTP. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-3">
          <Phone size={22} className="text-amber-400" />
        </div>
        <h2 className="text-zinc-100 font-display font-semibold text-lg">Enter Mobile Number</h2>
        <p className="text-zinc-500 text-xs mt-1">We'll send a one-time password via SMS</p>
      </div>

      {/* Phone input with +91 prefix */}
      <div className="flex items-center bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden focus-within:border-amber-500/60 transition-colors">
        <span className="px-3.5 py-3.5 text-zinc-400 text-sm font-medium border-r border-zinc-700 shrink-0 select-none">
          +91
        </span>
        <input
          type="tel"
          value={phone}
          onChange={e => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setError(''); }}
          placeholder="98765 43210"
          inputMode="numeric"
          autoComplete="tel-national"
          autoFocus
          className="flex-1 bg-transparent px-3.5 py-3.5 text-zinc-100 placeholder-zinc-600 text-base focus:outline-none tracking-wider"
        />
      </div>

      {error && (
        <p className="text-red-400 text-xs flex items-center gap-1.5">
          <span className="inline-block w-1 h-1 rounded-full bg-red-400 shrink-0" />
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || phone.length !== 10}
        className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-900 font-bold rounded-xl transition-colors text-base"
      >
        {loading ? (
          <RefreshCw size={17} className="animate-spin" />
        ) : (
          <ArrowRight size={17} />
        )}
        {loading ? 'Sending OTP…' : 'Send OTP'}
      </button>

      <p className="text-zinc-600 text-xs text-center">
        For testing, use <span className="text-amber-500 font-mono">9999999999</span> → OTP <span className="text-amber-500 font-mono">123456</span>
      </p>
    </form>
  );
};

// ─── OTP step ─────────────────────────────────────────────────────────────────
interface OTPStepProps {
  phone: string;
  onBack: () => void;
  onSuccess: () => void;
}

const OTPStep: React.FC<OTPStepProps> = ({ phone, onBack, onSuccess }) => {
  const [digits, setDigits]   = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer]     = useState(RESEND_COOLDOWN);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { setUser } = useUserStore();

  // Countdown timer
  useEffect(() => {
    setTimer(RESEND_COOLDOWN);
    setCanResend(false);
    const id = setInterval(() => {
      setTimer(t => {
        if (t <= 1) { clearInterval(id); setCanResend(true); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-focus first box on mount
  useEffect(() => { inputRefs.current[0]?.focus(); }, []);

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next  = [...digits];
    next[index] = digit;
    setDigits(next);
    setError('');
    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        // Clear current box
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        // Move to prev box and clear it
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (pasted) {
      const next = Array(OTP_LENGTH).fill('');
      pasted.split('').forEach((ch, i) => { next[i] = ch; });
      setDigits(next);
      const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
      inputRefs.current[focusIndex]?.focus();
    }
  };

  const otp = digits.join('');

  const submitOTP = useCallback(async (otpValue: string) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/api/auth/verify-otp', {
        phone: `+91${phone}`,
        otp:   otpValue,
      });
      setUser(data.user, data.token);
      toast.success(
        data.user?.name
          ? `Welcome back, ${data.user.name.split(' ')[0]}!`
          : 'Login successful!'
      );
      onSuccess();
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })
        ?.response?.data?.message ?? 'Invalid OTP. Please try again.';
      setError(msg);
      // Clear all boxes and refocus first
      setDigits(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } finally {
      setLoading(false);
    }
  }, [phone, setUser, onSuccess]);

  // Auto-submit when all 6 digits are filled
  useEffect(() => {
    if (otp.length === OTP_LENGTH && !loading) {
      submitOTP(otp);
    }
  }, [otp, loading, submitOTP]);

  const handleResend = async () => {
    setResending(true);
    try {
      await api.post('/api/auth/send-otp', { phone: `+91${phone}` });
      toast.success('New OTP sent!');
      setDigits(Array(OTP_LENGTH).fill(''));
      setError('');
      setTimer(RESEND_COOLDOWN);
      setCanResend(false);
      // Restart countdown
      const id = setInterval(() => {
        setTimer(t => {
          if (t <= 1) { clearInterval(id); setCanResend(true); return 0; }
          return t - 1;
        });
      }, 1000);
      inputRefs.current[0]?.focus();
    } catch {
      toast.error('Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto mb-3">
          <Shield size={22} className="text-amber-400" />
        </div>
        <h2 className="text-zinc-100 font-display font-semibold text-lg">Enter OTP</h2>
        <p className="text-zinc-500 text-xs mt-1">
          Sent to <span className="text-zinc-300">+91 {phone.slice(0, 5)}XXXXX</span>
        </p>
      </div>

      {/* 6-box OTP input */}
      <div className="flex gap-2.5 justify-center" onPaste={handlePaste}>
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={el => { inputRefs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={e => handleChange(i, e.target.value)}
            onKeyDown={e => handleKeyDown(i, e)}
            disabled={loading}
            className={`w-11 h-13 text-center text-xl font-bold rounded-xl border transition-all focus:outline-none bg-zinc-900 text-zinc-100
              ${digit ? 'border-amber-500/60 bg-zinc-900/80' : 'border-zinc-700'}
              ${error ? 'border-red-500/60 shake' : ''}
              focus:border-amber-500 focus:bg-zinc-800
              disabled:opacity-50`}
            style={{ height: '3.25rem' }}
            autoComplete="one-time-code"
          />
        ))}
      </div>

      {error && (
        <p className="text-red-400 text-xs text-center flex items-center justify-center gap-1.5">
          <span className="inline-block w-1 h-1 rounded-full bg-red-400 shrink-0" />
          {error}
        </p>
      )}

      {/* Verify button — also triggers on auto-submit */}
      <button
        type="button"
        onClick={() => submitOTP(otp)}
        disabled={loading || otp.length !== OTP_LENGTH}
        className="w-full flex items-center justify-center gap-2 py-3.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-900 font-bold rounded-xl transition-colors text-base"
      >
        {loading ? (
          <RefreshCw size={17} className="animate-spin" />
        ) : (
          <Shield size={17} />
        )}
        {loading ? 'Verifying…' : 'Verify OTP'}
      </button>

      {/* Resend + back */}
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <ChevronLeft size={15} /> Change number
        </button>

        {canResend ? (
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="flex items-center gap-1.5 text-amber-400 hover:text-amber-300 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} className={resending ? 'animate-spin' : ''} />
            Resend OTP
          </button>
        ) : (
          <span className="text-zinc-600">
            Resend in <span className="text-zinc-400 tabular-nums">{timer}s</span>
          </span>
        )}
      </div>
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────
export const Login: React.FC = () => {
  const [step, setStep]   = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const navigate          = useNavigate();
  const location          = useLocation();
  const { isLoggedIn }    = useUserStore();

  // Already logged in → redirect away
  useEffect(() => {
    if (isLoggedIn) {
      const redirectTo = new URLSearchParams(location.search).get('redirect') ?? '/';
      navigate(redirectTo, { replace: true });
    }
  }, [isLoggedIn, location.search, navigate]);

  const redirectTo = new URLSearchParams(location.search).get('redirect') ?? '/';

  const handlePhoneSuccess = (p: string) => {
    setPhone(p);
    setStep('otp');
  };

  const handleOTPSuccess = () => {
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-screen pt-16 flex items-center justify-center px-4 bg-zinc-950">
      {/* Background texture */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(251,191,36,0.04)_0%,_transparent_60%)] pointer-events-none" />

      <div className="w-full max-w-sm relative">
        {/* Logo */}
        <Link to="/" className="flex flex-col items-center gap-3 mb-10 group">
          <div className="w-14 h-14 rounded-2xl bg-amber-500 group-hover:bg-amber-400 transition-colors flex items-center justify-center shadow-lg shadow-amber-900/30">
            <FishLogo />
          </div>
          <div className="text-center leading-none">
            <p className="text-2xl font-display font-bold text-zinc-100 tracking-wide group-hover:text-amber-400 transition-colors">
              Meen Kudam
            </p>
            <p className="text-amber-500/70 text-sm mt-0.5" style={{ fontFamily: 'serif' }}>
              மீன் குடம்
            </p>
          </div>
        </Link>

        {/* Card */}
        <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-7 shadow-2xl backdrop-blur-sm">
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-7">
            <div className={`h-0.5 flex-1 rounded-full transition-colors ${step === 'phone' || step === 'otp' ? 'bg-amber-500' : 'bg-zinc-800'}`} />
            <div className={`h-0.5 flex-1 rounded-full transition-colors ${step === 'otp' ? 'bg-amber-500' : 'bg-zinc-800'}`} />
          </div>

          {step === 'phone' && (
            <PhoneStep onSuccess={handlePhoneSuccess} />
          )}

          {step === 'otp' && (
            <OTPStep
              phone={phone}
              onBack={() => setStep('phone')}
              onSuccess={handleOTPSuccess}
            />
          )}
        </div>

        <p className="text-center text-zinc-700 text-xs mt-6 leading-relaxed px-4">
          By continuing, you agree to our{' '}
          <span className="text-zinc-500">Terms of Service</span> and{' '}
          <span className="text-zinc-500">Privacy Policy</span>.
        </p>
      </div>
    </div>
  );
};
