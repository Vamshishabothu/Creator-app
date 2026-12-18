import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Mail,
  Plus,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const CHECKERBOARD_STYLE = {
  backgroundColor: '#f3f3f5',
  backgroundImage:
    'linear-gradient(45deg, #e5e5e8 25%, transparent 25%), linear-gradient(-45deg, #e5e5e8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e5e8 75%), linear-gradient(-45deg, transparent 75%, #e5e5e8 75%)',
  backgroundSize: '12px 12px',
  backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0px',
};

function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="h-[18px] w-[18px] fill-[#18171D]" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

export function AuthModal({ onClose }) {
  const navigate = useNavigate();
  const { loginWithSession, updateSessionUser } = useAuth();

  // Steps: '3a-email' | '3a-phone' | '3b' | '3b-recovery-1' | '3b-recovery-2' | '3c' | '3e' | '3f'
  const [step, setStep] = useState('3a-email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // OTP state (3e)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCountdown, setOtpCountdown] = useState(30);
  const [devPreviewCode, setDevPreviewCode] = useState('');
  const otpRefs = useRef([]);

  // Profile completion state (3f)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [usernameSuggestions, setUsernameSuggestions] = useState([]);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [rawImageSrc, setRawImageSrc] = useState('');
  const [cropZoom, setCropZoom] = useState(1.1);
  const [uploadError, setUploadError] = useState('');
  const [cropFailed, setCropFailed] = useState(false);
  const fileInputRef = useRef(null);

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (step !== '3e' || otpCountdown <= 0) return undefined;
    const timer = setInterval(() => {
      setOtpCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, otpCountdown]);

  useEffect(() => {
    if (step !== '3f' || !username.trim()) return undefined;
    const timer = setTimeout(() => {
      handleUsernameBlur();
    }, 300);
    return () => clearTimeout(timer);
  }, [step, username, lastName]);

  async function handleContinueEmail(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest('/auth/check-identifier', {
        method: 'POST',
        body: JSON.stringify({ identifier: email, mode: 'email' }),
      });
      setPassword('');
      setStep(res.exists ? '3b' : '3c');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleContinuePhone(e) {
    e.preventDefault();
    setError('');
    if (phone.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest('/auth/phone/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: `+91${phone}` }),
      });
      setOtpTarget(res.target);
      setOtpDigits(['', '', '', '', '', '']);
      setOtpCountdown(30);
      setDevPreviewCode(res.devPreviewCode || '');
      setStep('3e');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      loginWithSession(res.token, res.user);
      navigate(res.user.hasCompletedOnboarding ? '/bookings' : '/preview');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setOtpTarget(res.target);
      setOtpDigits(['', '', '', '', '', '']);
      setOtpCountdown(30);
      setDevPreviewCode(res.devPreviewCode || '');
      setStep('3e');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendResetLink(e) {
    e?.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiRequest('/auth/password/forgot', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setStep('3b-recovery-2');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleOAuth(provider) {
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest('/auth/oauth', {
        method: 'POST',
        body: JSON.stringify({ provider }),
      });
      loginWithSession(res.token, res.user);
      if (res.user.hasCompletedOnboarding) {
        navigate('/bookings');
      } else {
        setStep('3f');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleOtpChange(index, value) {
    const cleaned = value.replace(/\D/g, '');
    setError('');
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, idx) => {
        next[idx] = c;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(5, chars.length);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index, e) {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const code = otpDigits.join('');
      const res = await apiRequest('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ target: otpTarget, code }),
      });
      loginWithSession(res.token, res.user);
      if (res.user.hasCompletedOnboarding) {
        navigate('/bookings');
      } else {
        setStep('3f');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResendOtp() {
    if (otpCountdown > 0) return;
    setError('');
    try {
      const res = await apiRequest('/auth/otp/resend', {
        method: 'POST',
        body: JSON.stringify({ target: otpTarget }),
      });
      setOtpCountdown(30);
      setDevPreviewCode(res.devPreviewCode || '');
    } catch (err) {
      setError(err.message);
    }
  }

  function handlePickPhoto(e) {
    const file = e.target.files?.[0];
    setUploadError('');
    setCropFailed(false);
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('This file is not supported. Please use a PNG or JPG under 5MB.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('This file is too large. Please use a PNG or JPG under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setCropFailed(true);
      setCropModalOpen(true);
    };
    reader.onload = () => {
      setRawImageSrc(String(reader.result));
      setCropZoom(1.1);
      setCropModalOpen(true);
    };
    reader.readAsDataURL(file);
  }

  function applyCroppedAvatar() {
    const img = new Image();
    img.onerror = () => {
      setCropFailed(true);
    };
    img.onload = () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height) / cropZoom;
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL('image/jpeg', 0.85));
        setUploadError('');
        setCropModalOpen(false);
      } catch {
        setCropFailed(true);
      }
    };
    img.src = rawImageSrc;
  }

  async function handleUsernameBlur() {
    const clean = username.trim().toLowerCase();
    if (!clean) return;
    if (!/^[a-z0-9._-]{3,30}$/.test(clean)) {
      setUsernameError('Username must be 3-30 characters (letters, numbers, ., _, -).');
      setUsernameSuggestions([]);
      return;
    }
    try {
      const res = await apiRequest(
        `/creator/check-username?username=${encodeURIComponent(clean)}&lastName=${encodeURIComponent(lastName)}`
      );
      setUsernameError(res.available ? '' : res.error || 'This username is already taken.');
      setUsernameSuggestions(res.suggestions || []);
    } catch {
      // Ignore if unauthenticated
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError('First name and last name are required.');
      return;
    }
    if (!avatarUrl) {
      setUploadError('A profile photo is required');
      return;
    }
    const cleanUser = username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(cleanUser)) {
      setUsernameError('Username must be 3-30 characters (letters, numbers, ., _, -).');
      return;
    }
    setUsernameError('');
    setBusy(true);
    try {
      const res = await apiRequest('/creator/profile', {
        method: 'PUT',
        body: JSON.stringify({ firstName, lastName, username: cleanUser, avatarUrl }),
      });
      updateSessionUser(res.user);
      navigate('/preview');
    } catch (err) {
      if (err.status === 409) {
        setUsernameError(err.message);
        setUsernameSuggestions(err.data?.suggestions || []);
      } else if (err.message === 'A profile photo is required') {
        setUploadError(err.message);
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  const isEmailEmpty = !email.trim();
  const isPhoneInvalid = phone.length !== 10;
  const isProfileReady =
    Boolean(firstName.trim()) &&
    Boolean(lastName.trim()) &&
    Boolean(username.trim()) &&
    !usernameError;

  return (
    <div className="relative w-full max-w-[560px] rounded-[24px] border border-[#E2E0E6] bg-white shadow-elevation-md">
      {onClose && step !== '3f' && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close auth modal"
          className="absolute right-5 top-5 rounded-lg p-1.5 text-[#5F5F69] transition hover:bg-[#F5F6F9] hover:text-[#18171D]"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {/* 3a — Sign In or Sign Up (Email) */}
      {step === '3a-email' && (
        <>
          <div className="px-8 pb-8 pt-12 sm:px-12">
            <div className="mx-auto flex flex-col items-center text-center">
              <div
                style={CHECKERBOARD_STYLE}
                className="h-[72px] w-[72px] rounded-[36px] border border-[#F0EEEB]"
              />
              <h2 className="mt-6 text-[22px] font-semibold tracking-tight text-[#353241]">
                Welcome to Creators.app
              </h2>
              <p className="mt-1 text-[14px] text-[#5F5F69]">
                Please sign in or sign up below.
              </p>
            </div>

            <form onSubmit={handleContinueEmail} noValidate className="mt-6 space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between text-[14px]">
                  <label className="font-medium text-[#353241]">Email</label>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setStep('3a-phone');
                    }}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5F5F69] transition hover:text-[#18171D]"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Use Mobile Number
                  </button>
                </div>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@email.com"
                  className={`h-[56px] w-full rounded-[10px] border bg-white px-4 text-[15px] text-[#18171D] outline-none transition placeholder:text-[#9B9AA4] ${
                    error
                      ? 'border-[#D64B3E] focus:border-[#D64B3E]'
                      : 'border-[#E2E0E6] focus:border-[#18171D]'
                  }`}
                />

                {error && (
                  <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#D64B3E]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={busy || isEmailEmpty}
                className="h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white transition hover:bg-[#2B2933] disabled:cursor-not-allowed disabled:bg-[#E5E4EA] disabled:text-[#8E8D98]"
              >
                {busy ? 'Please wait...' : 'Continue with Email'}
              </button>
            </form>
          </div>

          <div className="border-t border-[#F0EEEB] px-8 pb-12 pt-8 sm:px-12">
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handleOAuth('google')}
                disabled={busy}
                className="flex h-[42px] w-full items-center justify-center gap-2.5 rounded-[12px] border border-[#E2E0E6] bg-[#FAFAF8] px-6 text-[14px] font-medium text-[#18171D] transition hover:bg-[#F3F2EE]"
              >
                <GoogleIcon />
                Sign in with Google
              </button>
              <button
                type="button"
                onClick={() => handleOAuth('apple')}
                disabled={busy}
                className="flex h-[42px] w-full items-center justify-center gap-2.5 rounded-[12px] border border-[#E2E0E6] bg-[#FAFAF8] px-6 text-[14px] font-medium text-[#18171D] transition hover:bg-[#F3F2EE]"
              >
                <AppleIcon />
                Sign in with Apple
              </button>
            </div>
          </div>
        </>
      )}

      {/* 3a — Sign In or Sign Up via Phone (ACC-001a & Filled) */}
      {step === '3a-phone' && (
        <div className="px-8 py-12 sm:px-12">
          <div className="mx-auto flex flex-col items-center text-center">
            <div
              style={CHECKERBOARD_STYLE}
              className="h-[72px] w-[72px] rounded-[36px] border border-[#F0EEEB]"
            />
            <h2 className="mt-6 text-[22px] font-semibold tracking-tight text-[#353241]">
              Welcome to Creators.app
            </h2>
            <p className="mt-1 text-[14px] text-[#5F5F69]">
              Please sign in or sign up below.
            </p>
          </div>

          <form onSubmit={handleContinuePhone} className="mt-6 space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-[14px]">
                <label className="font-medium text-[#353241]">Mobile number</label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('3a-email');
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5F5F69] transition hover:text-[#18171D]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Use Email
                </button>
              </div>

              <div
                className={`flex h-[56px] w-full items-center overflow-hidden rounded-[10px] border bg-white transition ${
                  error
                    ? 'border-[#D64B3E] focus-within:border-[#D64B3E]'
                    : 'border-[#E2E0E6] focus-within:border-[#18171D]'
                }`}
              >
                <span className="flex h-full shrink-0 items-center gap-1.5 border-r border-[#E2E0E6] bg-[#FAFAF8] px-3.5 text-[14px] font-medium text-[#353241] select-none">
                  <span>IN</span>
                  <span>+91</span>
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setPhone(digitsOnly);
                    if (error) setError('');
                  }}
                  placeholder="00000 00000"
                  className="h-full w-full bg-transparent px-3.5 text-[15px] tracking-wide text-[#18171D] outline-none placeholder:text-[#9B9AA4]"
                />
              </div>

              {error && (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#D64B3E]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy || isPhoneInvalid}
              className="h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white transition hover:bg-[#2B2933] disabled:cursor-not-allowed disabled:bg-[#E5E4EA] disabled:text-[#8E8D98]"
            >
              {busy ? 'Please wait...' : 'Send Code'}
            </button>
          </form>
        </div>
      )}

      {/* 3b — Existing Account Password */}
      {step === '3b' && (
        <div className="px-8 py-10 sm:px-12">
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('3a-email');
            }}
            className="mb-5 inline-flex items-center text-[#5F5F69] transition hover:text-[#18171D]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-between rounded-[10px] bg-[#F5F4EF] px-4 py-3 text-[14px]">
            <span className="text-[#353241]">{email}</span>
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep('3a-email');
              }}
              className="font-semibold text-[#18171D] hover:underline"
            >
              Edit
            </button>
          </div>

          <h2 className="mt-6 text-[18px] font-semibold text-[#18171D]">
            Enter your password
          </h2>
          <p className="mt-1 text-[14px] text-[#5F5F69]">
            Welcome back! Enter your password to continue.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  autoFocus
                  className={`h-[52px] w-full rounded-[10px] border bg-white pl-4 pr-11 text-[15px] text-[#18171D] outline-none ${
                    error
                      ? 'border-[#D64B3E] focus:border-[#D64B3E]'
                      : 'border-[#E2E0E6] focus:border-[#18171D]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5F5F69]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {error && (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#D64B3E]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {error}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('3b-recovery-1');
                }}
                className="text-[13px] font-semibold text-[#18171D] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={busy || !password}
              className="h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white transition hover:bg-[#2B2933] disabled:bg-[#E5E4EA] disabled:text-[#8E8D98]"
            >
              {busy ? 'Logging in...' : 'Log In'}
            </button>
          </form>
        </div>
      )}

      {/* 3b-recovery-1 — Reset Password Request (ACC-006) */}
      {step === '3b-recovery-1' && (
        <div className="px-8 py-10 sm:px-12">
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('3b');
            }}
            className="mb-5 inline-flex items-center text-[#5F5F69] transition hover:text-[#18171D]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-between rounded-[10px] bg-[#F5F4EF] px-4 py-3 text-[14px]">
            <span className="text-[#353241]">{email}</span>
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep('3a-email');
              }}
              className="font-semibold text-[#18171D] hover:underline"
            >
              Edit
            </button>
          </div>

          <h2 className="mt-6 text-[18px] font-semibold text-[#18171D]">
            Reset your password
          </h2>
          <p className="mt-1 text-[14px] text-[#5F5F69]">
            We&apos;ll send a reset link to the email above.
          </p>

          <form onSubmit={handleSendResetLink} className="mt-6 space-y-4">
            {error && <p className="text-[13px] text-[#D64B3E]">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white hover:bg-[#2B2933]"
            >
              {busy ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        </div>
      )}

      {/* 3b-recovery-2 — Check Your Inbox (ACC-006) */}
      {step === '3b-recovery-2' && (
        <div className="px-8 py-10 sm:px-12">
          <button
            type="button"
            onClick={() => setStep('3b-recovery-1')}
            className="mb-5 inline-flex items-center text-[#5F5F69] transition hover:text-[#18171D]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-between rounded-[10px] bg-[#F5F4EF] px-4 py-3 text-[14px]">
            <span className="text-[#353241]">{email}</span>
            <button
              type="button"
              onClick={() => setStep('3a-email')}
              className="font-semibold text-[#18171D] hover:underline"
            >
              Edit
            </button>
          </div>

          <h2 className="mt-6 text-[18px] font-semibold text-[#18171D]">Check your inbox</h2>
          <p className="mt-1 text-[14px] text-[#5F5F69]">
            We&apos;ve sent a password reset link to {email}.
          </p>

          <button
            type="button"
            onClick={() => setStep('3b')}
            className="mt-6 h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white hover:bg-[#2B2933]"
          >
            Back to Log In
          </button>

          <p className="mt-4 text-[13px] text-[#5F5F69]">
            Didn&apos;t get it?{' '}
            <button
              type="button"
              onClick={handleSendResetLink}
              className="font-medium text-[#18171D] hover:underline"
            >
              Resend link
            </button>
          </p>
        </div>
      )}

      {/* 3c — New Account Create Password */}
      {step === '3c' && (
        <div className="px-8 py-10 sm:px-12">
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('3a-email');
            }}
            className="mb-5 inline-flex items-center text-[#5F5F69] transition hover:text-[#18171D]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center justify-between rounded-[10px] bg-[#F5F4EF] px-4 py-3 text-[14px]">
            <span className="text-[#353241]">{email}</span>
            <button
              type="button"
              onClick={() => {
                setError('');
                setStep('3a-email');
              }}
              className="font-semibold text-[#18171D] hover:underline"
            >
              Edit
            </button>
          </div>

          <h2 className="mt-6 text-[18px] font-semibold text-[#18171D]">
            Create a password
          </h2>
          <p className="mt-1 text-[14px] text-[#5F5F69]">
            You&apos;re creating a new Creators.app account.
          </p>

          <form onSubmit={handleRegister} className="mt-5 space-y-4">
            <div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Create a password"
                  autoFocus
                  className={`h-[52px] w-full rounded-[10px] border bg-white pl-4 pr-11 text-[15px] text-[#18171D] outline-none ${
                    error
                      ? 'border-[#D64B3E] focus:border-[#D64B3E]'
                      : 'border-[#E2E0E6] focus:border-[#18171D]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#5F5F69]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {error ? (
                <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#D64B3E]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {error}
                </p>
              ) : (
                <p className="mt-2 text-[12px] text-[#7A7984]">
                  Use 8+ characters with a mix of letters, numbers &amp; symbols.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy || !password}
              className="h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white transition hover:bg-[#2B2933] disabled:bg-[#E5E4EA] disabled:text-[#8E8D98]"
            >
              {busy ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        </div>
      )}

      {/* 3e — OTP Verification */}
      {step === '3e' && (
        <div className="px-8 py-10 sm:px-12">
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep(otpTarget.includes('@') ? '3c' : '3a-phone');
            }}
            className="mb-5 inline-flex items-center text-[#5F5F69] transition hover:text-[#18171D]"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <h2 className="text-[18px] font-semibold text-[#18171D]">Enter verification code</h2>
          <p className="mt-1 text-[14px] text-[#5F5F69]">
            We sent a 6-digit code to {otpTarget}.
          </p>

          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
            <div className="grid grid-cols-6 gap-2.5">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  className={`h-[56px] w-full rounded-[10px] border text-center text-[20px] font-semibold outline-none ${
                    error
                      ? 'border-[#D64B3E] text-[#D64B3E] focus:border-[#D64B3E]'
                      : 'border-[#E2E0E6] text-[#18171D] focus:border-[#18171D]'
                  }`}
                />
              ))}
            </div>

            {error && (
              <p className="flex items-center gap-1.5 text-[12px] text-[#D64B3E]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </p>
            )}

            {devPreviewCode && (
              <p className="text-center text-[12px] text-[#7A7984]">
                Test OTP (email/SMS gateway not set):{' '}
                <button
                  type="button"
                  onClick={() => setOtpDigits(devPreviewCode.split(''))}
                  className="font-semibold text-[#18171D] underline"
                >
                  {devPreviewCode}
                </button>
              </p>
            )}

            <p className="text-center text-[13px] text-[#5F5F69]">
              Didn&apos;t get a code?{' '}
              {otpCountdown > 0 ? (
                <span className="font-medium text-[#18171D]">
                  Resend in 00:{String(otpCountdown).padStart(2, '0')}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="font-semibold text-[#18171D] underline"
                >
                  Resend
                </button>
              )}
            </p>

            <button
              type="submit"
              disabled={busy || otpDigits.join('').length !== 6}
              className="h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white transition hover:bg-[#2B2933] disabled:bg-[#E5E4EA] disabled:text-[#8E8D98]"
            >
              {busy ? 'Verifying...' : 'Verify'}
            </button>
          </form>
        </div>
      )}

      {/* 3f — Profile Completion */}
      {step === '3f' && (
        <div className="px-8 py-10 sm:px-12">
          <div className="text-center">
            <h2 className="text-[22px] font-semibold text-[#18171D]">Complete your profile</h2>
            <p className="mt-1 text-[14px] text-[#5F5F69]">This is how fans will see you.</p>
          </div>

          <div className="mt-6 flex flex-col items-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`group relative flex h-[88px] w-[88px] items-center justify-center rounded-full bg-[#DFDEE4] text-[#5F5F69] transition hover:opacity-90 ${
                uploadError ? 'ring-2 ring-[#D64B3E]' : ''
              }`}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Avatar preview"
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <User className="h-9 w-9" />
              )}
              <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#18171D] text-white">
                <Plus className="h-3.5 w-3.5" />
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePickPhoto}
              className="hidden"
            />
            {uploadError && (
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[12px] text-[#D64B3E]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {uploadError}
              </p>
            )}
          </div>

          <form onSubmit={handleSaveProfile} noValidate className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#353241]">
                  First Name
                </label>
                <input
                  type="text"
                  placeholder="Aanya"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  className="h-[48px] w-full rounded-[10px] border border-[#E2E0E6] px-3.5 text-[14px] outline-none focus:border-[#18171D]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-[#353241]">
                  Last Name
                </label>
                <input
                  type="text"
                  placeholder="Kapoor"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  className="h-[48px] w-full rounded-[10px] border border-[#E2E0E6] px-3.5 text-[14px] outline-none focus:border-[#18171D]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#353241]">
                Username
              </label>
              <input
                type="text"
                placeholder="aanya"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase());
                  setUsernameError('');
                  setUsernameSuggestions([]);
                }}
                onBlur={handleUsernameBlur}
                required
                className={`h-[48px] w-full rounded-[10px] border px-3.5 text-[14px] outline-none ${
                  usernameError
                    ? 'border-[#D64B3E] focus:border-[#D64B3E]'
                    : 'border-[#E2E0E6] focus:border-[#18171D]'
                }`}
              />
              {usernameError ? (
                <div className="mt-2 space-y-2">
                  <p className="flex items-center gap-1.5 text-[12px] text-[#D64B3E]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {usernameError}
                  </p>
                  {usernameSuggestions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#5F5F69]">
                      <span>Try:</span>
                      {usernameSuggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setUsername(s);
                            setUsernameError('');
                            setUsernameSuggestions([]);
                          }}
                          className="rounded-full bg-[#F2F1F5] px-3 py-1 text-[12px] font-medium text-[#18171D] hover:bg-[#E5E4EA]"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-center text-[12px] text-[#7A7984]">
                  creators.app/{username || 'username'}
                </p>
              )}
            </div>

            {error && <p className="text-[13px] text-[#D64B3E]">{error}</p>}

            <button
              type="submit"
              disabled={busy || !isProfileReady}
              className="h-[48px] w-full rounded-[10px] bg-[#18171D] text-[14px] font-semibold text-white transition hover:bg-[#2B2933] disabled:bg-[#8E8D98] disabled:text-white"
            >
              {busy ? 'Saving...' : 'Continue'}
            </button>
          </form>

          {/* 3f Crop your photo / Upload failed Modal */}
          {cropModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-[380px] rounded-[20px] bg-white p-6 text-center shadow-elevation-md">
                {cropFailed ? (
                  <>
                    <h3 className="text-[18px] font-semibold text-[#18171D]">Upload failed</h3>
                    <p className="mt-1 text-[13px] text-[#5F5F69]">
                      Check your connection and try again.
                    </p>
                    <div className="mt-4 flex h-56 flex-col items-center justify-center rounded-[12px] bg-[#F5F4EF]">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#18171D]">
                        <AlertTriangle className="h-5 w-5" />
                      </span>
                      <p className="mt-2.5 text-[13px] font-medium text-[#18171D]">Upload failed</p>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setCropFailed(false);
                          setCropModalOpen(false);
                        }}
                        className="rounded-[10px] py-2.5 text-[13px] font-medium text-[#5F5F69] hover:bg-[#F5F6F9]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCropFailed(false);
                          fileInputRef.current?.click();
                        }}
                        className="rounded-[10px] bg-[#18171D] py-2.5 text-[13px] font-semibold text-white"
                      >
                        Try Again
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 className="text-[18px] font-semibold text-[#18171D]">Crop your photo</h3>
                    <p className="mt-1 text-[12px] text-[#5F5F69]">
                      For best results, use a PNG or JPG image at least 300 × 300px.
                    </p>
                    <div className="relative mt-4 h-56 w-full overflow-hidden rounded-[12px] bg-[#18171D]">
                      <img
                        src={rawImageSrc}
                        alt="Crop preview"
                        style={{ transform: `scale(${cropZoom})` }}
                        className="h-full w-full object-cover transition-transform"
                      />
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                        <div className="h-44 w-44 rounded-full border-2 border-white" />
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-3">
                      <ImageIcon className="h-3.5 w-3.5 text-[#7A7984]" />
                      <input
                        type="range"
                        min="1"
                        max="2.5"
                        step="0.05"
                        value={cropZoom}
                        onChange={(e) => setCropZoom(Number(e.target.value))}
                        className="w-full accent-[#18171D]"
                      />
                      <ImageIcon className="h-4 w-4 text-[#18171D]" />
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setCropModalOpen(false)}
                        className="rounded-[10px] py-2.5 text-[13px] font-medium text-[#5F5F69] hover:bg-[#F5F6F9]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={applyCroppedAvatar}
                        className="rounded-[10px] bg-[#18171D] py-2.5 text-[13px] font-semibold text-white"
                      >
                        Save Photo
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
