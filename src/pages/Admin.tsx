import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const MFA_KEY = 'admin_mfa_verified';
const MFA_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export default function Admin() {
  const [cards, setCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [mfaVerified, setMfaVerified] = useState(false);
  const [mfaModalOpen, setMfaModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [mfaPin, setMfaPin] = useState('');
  const [mfaError, setMfaError] = useState('');

  // Restore MFA from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(MFA_KEY);
      if (stored) {
        const { verifiedAt } = JSON.parse(stored);
        if (Date.now() - verifiedAt < MFA_DURATION) {
          setMfaVerified(true);
        } else {
          localStorage.removeItem(MFA_KEY);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    async function checkAuth() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = '/';
        return;
      }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (!profile || profile.role !== 'admin') {
        window.location.href = '/dashboard';
        return;
      }
      setAuthorized(true);
      await loadCards();
    }
    checkAuth();
  }, []);

  async function loadCards() {
    const { data } = await supabase
      .from('cards')
      .select('id, share_slug, title, status, legal_hold, disabled_at, created_at')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setCards(data);
    setLoading(false);
  }

  async function logSecurityEvent(eventType: string, actorId: string | null, details: any) {
    await supabase.from('security_logs').insert({ event_type: eventType, actor_id: actorId, details, ip_address: null });
  }

  function openMfaModal(action: () => void) {
    setPendingAction(action);
    setMfaPin('');
    setMfaError('');
    setMfaModalOpen(true);
  }

  function closeMfaModal() {
    setMfaModalOpen(false);
    setPendingAction(null);
  }

  async function handleMfaSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!mfaPin || mfaPin.length !== 4 || !/^\d{4}$/.test(mfaPin)) {
      setMfaError('Enter 4-digit PIN');
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase.from('profiles').select('admin_pin_hash').eq('id', user.id).single();
    if (!profile || !profile.admin_pin_hash) {
      setMfaError('Admin PIN not configured');
      return;
    }
    const { data: valid } = await supabase.rpc('verify_admin_pin', { p_user_id: user.id, p_pin: mfaPin });
    if (!valid) {
      await logSecurityEvent('admin_mfa_failed', user.id, {});
      setMfaError('Invalid admin PIN');
      return;
    }
    // MFA success — persist 24h
    localStorage.setItem(MFA_KEY, JSON.stringify({ verifiedAt: Date.now() }));
    setMfaVerified(true);
    closeMfaModal();
    pendingAction?.();
  }

  async function freezeCard(id: string, slug: string) {
    const doFreeze = async () => {
      const { error } = await supabase.from('cards').update({ disabled_at: new Date().toISOString(), disabled_reason: 'admin_freeze' }).eq('id', id);
      if (!error) {
        const { data: { user } } = await supabase.auth.getUser();
        await logSecurityEvent('admin_freeze', user?.id || null, { card_id: id, slug });
        setCards(cards.map(c => c.id === id ? { ...c, disabled_at: new Date().toISOString() } : c));
      }
    };

    if (mfaVerified) {
      doFreeze();
    } else {
      openMfaModal(doFreeze);
    }
  }

  if (!authorized) {
    if (loading) return <div className="flex min-h-dvh items-center justify-center bg-deep text-slate-300 safe-bottom">Access verify ho raha hai…</div>;
    return <div className="flex min-h-dvh items-center justify-center bg-deep text-slate-300 safe-bottom">Access denied. Sirf admins ke liye.</div>;
  }

  return (
    <>
      <div className="min-h-dvh bg-deep px-6 py-12 text-slate-100 safe-bottom">
        <div className="mx-auto max-w-4xl">
          <h1 className="serif text-3xl text-gold mb-8">Admin Dashboard</h1>
          <div className="space-y-3">
            {cards.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl bg-white/5 p-4 border border-white/10">
                <div>
                  <span className="font-medium text-white">{c.title}</span>
                  <span className="text-xs text-slate-400 ml-3">/{c.share_slug}</span>
                  <span className={`ml-3 text-xs px-2 py-0.5 rounded-full ${c.disabled_at ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                    {c.disabled_at ? 'FROZEN' : c.status}
                  </span>
                </div>
                {!c.disabled_at && (
                  <button onClick={() => freezeCard(c.id, c.share_slug)} className="rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/40">
                    Freeze Karo
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {mfaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={closeMfaModal}>
          <div className="w-full max-w-sm bg-slate-900 border border-white/10 rounded-2xl p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-display text-gold mb-4">Admin PIN Zaroori Hai</h2>
            <p className="text-sm text-slate-300 mb-4">Apna 4-digit admin PIN daal ke action confirm karo.</p>
            <form onSubmit={handleMfaSubmit} className="space-y-4">
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                required
                value={mfaPin}
                onChange={e => setMfaPin(e.target.value)}
                placeholder="••••"
                autoComplete="one-time-code"
                className="w-full text-center tracking-widest text-2xl rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white focus:outline-none focus:border-gold"
                aria-label="Enter 4-digit admin PIN"
                autoFocus
              />
              {mfaError && <p className="text-xs text-rose-400 text-center">{mfaError}</p>}
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={closeMfaModal} className="px-4 py-2 rounded-lg bg-white/10 text-slate-200 hover:bg-white/20">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blood text-white hover:bg-blood-dark">
                  Verify Karo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}