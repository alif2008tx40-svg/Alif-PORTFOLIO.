import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import {
  fetchAuthStatus,
  loginAdmin,
  setupAdminAccount,
} from '../lib/api';

interface AdminLoginModalProps {
  isOpen: boolean;
  defaultEmail: string;
  onClose: () => void;
  onAuthenticated: (token: string, email: string, envOverride: boolean) => void;
}

export function AdminLoginModal({
  isOpen,
  defaultEmail,
  onClose,
  onAuthenticated,
}: AdminLoginModalProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [envOverride, setEnvOverride] = useState(false);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setError('');
    setPassword('');
    setConfirmPassword('');
    setLoadingStatus(true);

    fetchAuthStatus()
      .then((status) => {
        if (!active) return;
        setConfigured(status.configured);
        setEnvOverride(status.envOverride);
        setEmail(status.email || defaultEmail);
      })
      .catch(() => {
        if (!active) return;
        setError('Could not reach the authentication server. Please try again.');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      active = false;
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, defaultEmail, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    if (!configured) {
      if (password.length < 8) {
        setError('Choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = configured
        ? await loginAdmin(email.trim(), password)
        : await setupAdminAccount(email.trim(), password);
      onAuthenticated(result.token, result.email, envOverride);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="owner-login-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B0B0B]/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            key="owner-login-dialog"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="owner-login-title"
            onClick={(e) => e.stopPropagation()}
            className="my-auto w-full max-w-md rounded-[22px] border border-[#E5E5E5] bg-white p-6 text-[#101010] sm:p-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#EAEAEA] pb-5">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B0B0B] text-white">
                  {configured ? (
                    <Lock className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  )}
                </span>
                <div>
                  <h2
                    id="owner-login-title"
                    className="font-[var(--font-display)] text-lg font-semibold uppercase tracking-[-0.02em] sm:text-xl"
                  >
                    {loadingStatus
                      ? 'Owner Access'
                      : configured
                        ? 'Owner Login'
                        : 'Claim Owner Access'}
                  </h2>
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.08em] text-[#777777]">
                    Private Portfolio Management
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close owner login"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D5D5D5] text-[#101010] transition-colors hover:border-[#101010] hover:bg-[#101010] hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            {loadingStatus ? (
              <div className="py-10 text-center text-xs uppercase tracking-[0.1em] text-[#777777]">
                Checking security status...
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {!configured && (
                  <p className="rounded-xl border border-[#D5D5D5] bg-[#F7F7F7] px-4 py-3 text-xs leading-relaxed text-[#444444]">
                    First-time setup: create your private owner password to lock the
                    Admin Dashboard. This setup form closes permanently once claimed.
                  </p>
                )}

                <div>
                  <label
                    htmlFor="owner-email"
                    className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]"
                  >
                    Owner Email
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alif2008tx40@gmail.com"
                    className="mt-1.5 w-full rounded-xl border border-[#D5D5D5] bg-white px-4 py-2.5 text-sm text-[#101010] focus:border-[#101010]"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="owner-password"
                    className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]"
                  >
                    {configured ? 'Password' : 'Create Strong Password (min 8 chars)'}
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="owner-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={configured ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full rounded-xl border border-[#D5D5D5] bg-white py-2.5 pr-11 pl-4 text-sm text-[#101010] focus:border-[#101010]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#666666] transition-colors hover:bg-[#F5F5F5] hover:text-[#101010]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={1.6} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={1.6} />
                      )}
                    </button>
                  </div>
                </div>

                {!configured && (
                  <div>
                    <label
                      htmlFor="owner-password-confirm"
                      className="block text-[10px] font-medium uppercase tracking-[0.09em] text-[#555555]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="owner-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="mt-1.5 w-full rounded-xl border border-[#D5D5D5] bg-white px-4 py-2.5 text-sm text-[#101010] focus:border-[#101010]"
                      required
                    />
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#101010] bg-[#F5F5F5] px-3.5 py-2.5 text-xs font-medium text-[#101010]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#0B0B0B] px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.09em] text-white transition-opacity hover:opacity-85 disabled:opacity-50"
                >
                  {submitting
                    ? configured
                      ? 'Signing In...'
                      : 'Setting Up...'
                    : configured
                      ? 'Sign In To Dashboard'
                      : 'Create Owner Account & Enter'}
                </button>

                <p className="text-center text-[11px] text-[#777777]">
                  Session stays strictly in memory and signs out when you close this tab.
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
