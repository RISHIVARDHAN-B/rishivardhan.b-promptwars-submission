import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './ui/BrandLogo';

interface AuthScreenProps {
  onBack: () => void;
}

export function AuthScreen({ onBack }: AuthScreenProps) {
  const { signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setError(
        err?.code === 'auth/popup-blocked'
          ? 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.'
          : err?.message || 'Unable to sign in right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#0B0C10] px-6 py-8 text-[#F4F4F6]">
      <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to CareerOS</span>
        </button>
        <BrandLogo />
      </div>

      <div className="mx-auto my-12 w-full max-w-md rounded-xl border border-white/10 bg-[#13151B] p-8">
        <div className="flex rounded-lg border border-white/8 bg-[#0B0C10] p-1">
          <button
            onClick={() => setMode('signup')}
            className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'signup' ? 'bg-[#181B23] text-white' : 'text-[#8E95A3] hover:text-white'
            }`}
          >
            Create Account
          </button>
          <button
            onClick={() => setMode('login')}
            className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-[#181B23] text-white' : 'text-[#8E95A3] hover:text-white'
            }`}
          >
            Sign In
          </button>
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold text-white">
          {mode === 'signup' ? 'Initialize Your CareerOS' : 'Welcome Back to CareerOS'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
          {mode === 'signup'
            ? 'Connect with Google to persist your personalized roadmap, projects, resume, and daily discipline streaks securely.'
            : 'Sign in with your Google account to resume your roadmap, focus sessions, and AI Career Agent.'}
        </p>

        {error && (
          <div className="mt-5 rounded-lg border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-4 py-3 text-xs text-[#FFB3C1]">
            {error}
          </div>
        )}

        <button
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0B0C10] transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>{loading ? 'Connecting…' : 'Continue with Google'}</span>
        </button>

        <div className="mt-6 flex items-start gap-2.5 border-t border-white/8 pt-5 text-xs text-[#8E95A3]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
          <p>
            Protected via Google Sign-In &amp; Firebase Authentication. Your career data belongs strictly to you and can be deleted anytime from Settings.
          </p>
        </div>
      </div>

      <div className="text-center text-xs text-[#6B7280]">
        CareerOS — From Career Confusion to Career Clarity
      </div>
    </div>
  );
}
