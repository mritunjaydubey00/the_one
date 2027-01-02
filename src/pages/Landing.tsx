import { useState } from 'react';
import { supabase } from '../lib/supabase';

type SenderRoute = 'dashboard' | 'editor';

export default function Landing({ onEnter, onDashboard, returnTo }: {
  onEnter: () => void;
  onDashboard: () => void;
  returnTo: SenderRoute | null;
}) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [age, setAge] = useState('');
  const [ageSubmitted, setAgeSubmitted] = useState(false);
  const [ageError, setAgeError] = useState(false);

  function authRedirectUrl() {
    const redirectUrl = new URL('/', window.location.origin);
    if (returnTo) redirectUrl.searchParams.set('returnTo', returnTo);
    return redirectUrl.toString();
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: authRedirectUrl() },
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
      options: { redirectTo: authRedirectUrl() },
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
    <main id="main-content" tabIndex={-1} className="relative flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 pb-8 text-center safe-bottom">
      <p className="script text-gold" style={{ fontSize: 'clamp(2.5rem, 1.5rem + 8vw, 4.5rem)' }}>The One</p>
      <h1 className="serif text-3xl leading-tight text-white">
        Kisi ne aapke liye ek khat likha hai
      </h1>
      <p className="max-w-md text-slate-300">
        Ek private pal, seal kiya hua — tab tak jab tak waqt na aa jaye. WhatsApp pe bhejo ya Instagram pe.
      </p>

      <div className="flex flex-col sm:flex-row gap-4 mt-4">
        <button
          type="button"
          onClick={onEnter}
          className="rounded-full bg-white/10 px-6 py-3 font-semibold text-white transition hover:bg-white/20 backdrop-blur"
        >
          Demo Khat Dekho
        </button>
        <button
          type="button"
          onClick={onDashboard}
          className="rounded-full bg-blood px-6 py-3 font-semibold text-white transition hover:bg-blood-dark"
        >
          Mere Khat
        </button>
      </div>

      <div className="mt-8 max-w-sm w-full rounded-2xl bg-white/5 p-6 border border-white/10">
        <h2 className="serif text-lg text-gold mb-3">
          {returnTo ? 'Continue karne ke liye sign in karo' : 'Sign in karke khat banao'}
        </h2>
        {returnTo && (
          <p className="text-sm text-slate-300 mb-3">
            Sign in ke baad {returnTo === 'editor' ? 'khat banane' : 'apne khaton'} par wapas jaoge.
          </p>
        )}
        {!ageSubmitted ? (
          <div className="space-y-3">
            <label htmlFor="age" className="text-sm text-slate-300 block text-left">
              Aapki umr kya hai?
            </label>
            <input
              id="age"
              name="age"
              type="number"
              min="1"
              max="120"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={`w-full max-w-xs px-4 py-3 bg-deep border rounded-lg text-white focus:border-gold ${ageError ? 'border-rose-500' : 'border-slate-700'}`}
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={ageError}
              aria-describedby={ageError ? 'age-error' : undefined}
              placeholder="Apni umr likho"
            />
            {ageError && <p id="age-error" role="alert" className="text-xs text-rose-400 text-center">18 saal ya usse zyada hona chahiye</p>}
            <button
              onClick={handleAgeSubmit}
              disabled={!age}
              className="w-full max-w-xs bg-blood text-white py-3 rounded-lg disabled:opacity-50"
            >
              Aage badho
            </button>
            <p className="text-xs text-slate-400 text-center">
              Aage badhkar aap <a href="/terms" className="text-gold hover:underline">Terms (Seva ki Shartein)</a> aur <a href="/privacy" className="text-gold hover:underline">Privacy Notice (Gopniyata)</a> accept karte hain.
            </p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              className="w-full rounded-xl bg-white text-slate-900 font-semibold py-2.5 text-sm mb-4 transition hover:bg-slate-200"
            >
              Google se sign in karo
            </button>
            <div className="text-slate-400 text-xs mb-4">— Ya —</div>
            {sent ? (
              <p role="status" aria-live="polite" className="text-sm text-emerald-400">Apna email check karo — magic link aaya hoga!</p>
            ) : (
              <form onSubmit={handleLogin} className="flex flex-col gap-3">
                <label htmlFor="signin-email" className="sr-only">Aapka email</label>
                <input
                  id="signin-email"
                  name="email"
                  type="email"
                  required
                  placeholder="aapka@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  spellCheck={false}
                  className="rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white focus:border-gold"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-gold text-slate-950 font-semibold py-2.5 text-sm transition hover:bg-gold-dark"
                >
                  Magic Link bhejo
                </button>
              </form>
            )}
          </>
        )}
      </div>
      <footer className="mt-auto w-full border-t border-white/10 pt-6">
        <nav aria-label="Public information" className="flex flex-wrap justify-center gap-x-5 gap-y-3 text-sm">
          <a href="/refunds" className="text-slate-300 hover:text-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
            Daam, validity aur refunds
          </a>
          <a href="/privacy" className="text-slate-300 hover:text-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
            Privacy Notice / Gopniyata
          </a>
          <a href="/terms" className="text-slate-300 hover:text-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
            Terms / Shartein
          </a>
          <a href="/contact" className="text-slate-300 hover:text-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
            Sampark
          </a>
          <a href="/grievance" className="text-slate-300 hover:text-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold">
            Abuse report
          </a>
        </nav>
      </footer>
    </main>
  );
}