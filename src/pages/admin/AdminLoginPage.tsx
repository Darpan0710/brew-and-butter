import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';
import { HairlineDraw, Reveal, TextMaskReveal } from '../../components/Reveal';
import { BistroHouseSeal } from '../../components/BrandFlourishes';
import {
  AnimatedArrowLeftIcon,
  AnimatedCopyIcon,
  AnimatedLockIcon,
} from '../../components/AnimatedIcons';

const DEMO_EMAIL = 'admin@brewandbutter.demo';
const DEMO_PASS = 'BrewButter@123';

export function AdminLoginPage() {
  const { isAuthenticated, initializing, login } = useAdminAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!initializing && isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const attemptLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setLoading(true);
    try {
      await login(targetEmail.trim(), targetPassword.trim());
      showToast('Signed in to Brew & Butter Admin.');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await attemptLogin(email, password);
  };

  const handleOneClickDemo = async () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASS);
    await attemptLogin(DEMO_EMAIL, DEMO_PASS);
  };

  const copyValue = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    showToast(`${label} copied.`);
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#26201B] flex flex-col justify-between p-5 md:p-10 overflow-x-clip">
      <Reveal immediate delay={0.04} y={10} className="max-w-md w-full mx-auto">
        <Link
          to="/"
          className="bb-editorial-link inline-flex items-center gap-2 text-xs font-medium text-[#6E6359] hover:text-[#26201B] transition-colors"
        >
          <AnimatedArrowLeftIcon className="w-3.5 h-3.5" />
          Back to Brew &amp; Butter Storefront
        </Link>
      </Reveal>

      <main className="max-w-md w-full mx-auto my-8 space-y-6">
        <Reveal immediate delay={0.08} y={16}>
          <div className="bg-[#FAF7F2] border border-[#26201B]/15 p-6 sm:p-8 md:p-9">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#3B2E26] font-medium">
                  <AnimatedLockIcon className="w-3.5 h-3.5" />
                  <span>Staff Management Console</span>
                </div>
                <TextMaskReveal immediate delay={0.12}>
                  <h1 className="font-serif text-3xl font-medium text-[#26201B] mt-2">
                    Brew &amp; Butter <span className="italic">Admin</span>
                  </h1>
                </TextMaskReveal>
              </div>
              <BistroHouseSeal className="w-12 h-12 text-[#3B2E26]/75 hidden sm:block shrink-0" />
            </div>

            <p className="text-sm text-[#6E6359] mt-2 leading-relaxed">
              Sign in to manage orders, table reservations, menu items, website content, and café settings.
            </p>

            <HairlineDraw immediate delay={0.2} className="bg-[#26201B]/12 mt-6" />

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="adm-email" className="block text-xs font-medium text-[#26201B] mb-1.5">
                  Admin Email
                </label>
                <input
                  id="adm-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@brewandbutter.demo"
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label htmlFor="adm-pass" className="block text-xs font-medium text-[#26201B] mb-1.5">
                  Password
                </label>
                <input
                  id="adm-pass"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-4 py-3 text-sm focus:border-[#3B2E26] focus:outline-none transition-colors"
                />
              </div>

              {error && (
                <div role="alert" className="p-3 bg-[#2C1615] text-[#FAF7F2] text-xs">
                  {error}
                </div>
              )}

              <motion.button
                type="submit"
                whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                disabled={loading}
                className="w-full bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] disabled:opacity-50 py-3 px-5 text-sm font-medium transition-colors"
              >
                {loading ? 'Verifying...' : 'Sign In to Dashboard'}
              </motion.button>
            </form>
          </div>
        </Reveal>

        {/* Clearly visible Demo Access credentials panel */}
        <Reveal immediate delay={0.18} y={16}>
          <section
            aria-label="Demo access credentials"
            className="bg-[#EBE4D8] border border-[#26201B]/15 p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-base font-medium text-[#3B2E26]">Demo Access</h2>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(DEMO_EMAIL);
                    setPassword(DEMO_PASS);
                    setError(null);
                    showToast('Demo credentials filled.', 'info');
                  }}
                  className="font-medium text-[#6E6359] hover:text-[#26201B] underline underline-offset-4"
                >
                  Auto-fill
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleOneClickDemo}
                  className="font-medium text-[#3B2E26] hover:underline underline-offset-4"
                >
                  Fill &amp; Sign In
                </button>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3 bg-[#FAF7F2] border border-[#26201B]/10 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[11px] text-[#6E6359]">Email</span>
                  <span className="font-mono text-xs text-[#26201B] break-all">{DEMO_EMAIL}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(DEMO_EMAIL, 'Demo email')}
                  aria-label="Copy demo email"
                  className="p-1.5 text-[#6E6359] hover:text-[#26201B] shrink-0"
                >
                  <AnimatedCopyIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 bg-[#FAF7F2] border border-[#26201B]/10 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[11px] text-[#6E6359]">Password</span>
                  <span className="font-mono text-xs text-[#26201B]">{DEMO_PASS}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue(DEMO_PASS, 'Demo password')}
                  aria-label="Copy demo password"
                  className="p-1.5 text-[#6E6359] hover:text-[#26201B] shrink-0"
                >
                  <AnimatedCopyIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[#6E6359] leading-relaxed">
              For this fictional portfolio demonstration environment only. Demo admin authentication is stored locally in your browser (not production security).
            </p>
          </section>
        </Reveal>
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-xs text-[#6E6359]">
        Brew &amp; Butter · Satellite, Ahmedabad (Fictional Demo)
      </footer>
    </div>
  );
}
