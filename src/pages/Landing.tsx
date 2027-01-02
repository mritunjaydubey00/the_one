import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Landing({ onEnter, onDashboard }: { onEnter: () => void; onDashboard: () => void }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [age, setAge] = useState('');
  const [ageSubmitted, setAgeSubmitted] = useState(false);
  const [ageError, setAgeError] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      alert(error.message);
    } else {
      setSent(true);
    }
  }

  async function handleGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) alert(error.message);
  }

  function handleAgeSubmit() {
    const n = parseInt(age, 10);
    if (n >= 18) {
      setAgeSubmitted(true);
      setAgeError(false);
    } else {
      setAgeError(true);
    }
  }

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 text-center safe-bottom">
      <p className="script text-gold" style={{ fontSize: 'clamp(2.5rem, 1.5rem + 8vw, 4.5rem)' }}>The One</p>
      <h1 className="serif text-3xl leading-tight text-white">
        Someone made a letter just for you
      </h1>
      <p className="max-w-md text-slate-300">
        A private moment, sealed until it's time. Share it via WhatsApp or Instagram.
      </p>

      <div className="flex flex-col sm:flex-row gap-4 mt-4">
        <button
          type="button"
          onClick={onEnter}
          className="rounded-full bg-white/10 px-6 py-3 font-semibold text-white transition hover:bg-white/20 backdrop-blur"
        >
          View Demo Letter
        </button>
        <button
          type="button"
          onClick={onDashboard}
          className="rounded-full bg-blood px-6 py-3 font-semibold text-white transition hover:bg-blood-dark"
        >
          My Letters
        </button>
      </div>

      <div className="mt-8 max-w-sm w-full rounded-2xl bg-white/5 p-6 border border-white/10">
        <h2 className="serif text-lg text-gold mb-3">Sign in to Create Letters</h2>
        {!ageSubmitted ? (
          <div className="space-y-3">
            <label htmlFor="age" className="text-sm text-slate-300 block text-left">
              What's your age?
            </label>
            <input
              id="age"
              type="number"
              min="1"
              max="120"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={`w-full max-w-xs px-4 py-3 bg-deep border rounded-lg text-white focus:outline-none focus:border-gold ${ageError ? 'border-rose-500' : 'border-slate-700'}`}
              inputMode="numeric"
              placeholder="Enter your age"
              autoFocus
            />
            {ageError && <p className="text-xs text-rose-400 text-center">Must be 18 or older</p>}
            <button
              onClick={handleAgeSubmit}
              disabled={!age}
              className="w-full max-w-xs bg-blood text-white py-3 rounded-lg disabled:opacity-50"
            >
              Continue
            </button>
            <p className="text-xs text-slate-400 text-center">
              By continuing, you accept the <a href="/terms" className="text-gold hover:underline">Terms</a> &amp; <a href="/privacy" className="text-gold hover:underline">Privacy Notice</a>.
            </p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              className="w-full rounded-xl bg-white text-slate-900 font-semibold py-2.5 text-sm mb-4 transition hover:bg-slate-200"
            >
              Sign in with Google
            </button>
            <div className="text-slate-400 text-xs mb-4">— OR —</div>
            {sent ? (
              <p className="text-sm text-emerald-400">Check your email for the magic link login!</p>
            ) : (
              <form onSubmit={handleLogin} className="flex flex-col gap-3">
                <input
                  type="email"
                  required
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-gold"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-gold text-slate-950 font-semibold py-2.5 text-sm transition hover:bg-gold-dark"
                >
                  Send Magic Link
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </main>
  );
}