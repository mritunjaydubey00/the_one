import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

const MFA_KEY = 'admin_mfa_verified';
const MFA_DURATION = 24 * 60 * 60 * 1000; // 24 hours

type GrievanceTicket = {
  id: string;
  card_slug: string | null;
  category: string;
  complainant_email: string;
  details: string;
  status: string;
  sla_deadline: string;
  created_at: string;
};

function isGrievanceTicketArray(value: unknown): value is GrievanceTicket[] {
  return Array.isArray(value) && value.every((ticket) =>
    ticket &&
    typeof ticket.id === 'string' &&
    (ticket.card_slug === null || typeof ticket.card_slug === 'string') &&
    typeof ticket.category === 'string' &&
    typeof ticket.complainant_email === 'string' &&
    typeof ticket.details === 'string' &&
    typeof ticket.status === 'string' &&
    typeof ticket.sla_deadline === 'string' &&
    typeof ticket.created_at === 'string'
  );
}

export default function Admin() {
  const [cards, setCards] = useState<any[]>([]);
  const [grievanceTickets, setGrievanceTickets] = useState<GrievanceTicket[]>([]);
  const [grievanceTicketsLoaded, setGrievanceTicketsLoaded] = useState(false);
  const [grievanceTicketsLoading, setGrievanceTicketsLoading] = useState(false);
  const [grievanceTicketsError, setGrievanceTicketsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [accessState, setAccessState] = useState<'sign-in-required' | 'forbidden' | null>(null);
  const [mfaVerified, setMfaVerified] = useState(false);
  const [mfaModalOpen, setMfaModalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<((pin: string) => void) | null>(null);
  const [pendingActionValidatesPin, setPendingActionValidatesPin] = useState(true);
  const [mfaPin, setMfaPin] = useState('');
  const [mfaError, setMfaError] = useState('');
  const mfaDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = mfaDialogRef.current;
    if (mfaModalOpen && dialog && !dialog.open) dialog.showModal();
    else if (!mfaModalOpen && dialog?.open) dialog.close();
  }, [mfaModalOpen]);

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
        setAccessState('sign-in-required');
        setLoading(false);
        return;
      }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (!profile || profile.role !== 'admin') {
        setAccessState('forbidden');
        setLoading(false);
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

  async function loadGrievanceTickets(pin: string) {
    setGrievanceTicketsLoading(true);
    setGrievanceTicketsError('');
    try {
      const { data, error } = await supabase.rpc('list_admin_grievance_tickets', { p_pin: pin });
      if (error) {
        setGrievanceTicketsError(`Reports load nahi hue: ${error.message}`);
        return;
      }
      if (!data || typeof data !== 'object') {
        setGrievanceTicketsError('Reports load nahi hue: server ne valid ticket list nahi di.');
        return;
      }
      if ('error' in data && typeof data.error === 'string') {
        setGrievanceTicketsError(`Reports load nahi hue: ${data.error}`);
        return;
      }
      if (!('tickets' in data) || !isGrievanceTicketArray(data.tickets)) {
        setGrievanceTicketsError('Reports load nahi hue: server ne valid ticket list nahi di.');
        return;
      }
      setGrievanceTickets(data.tickets);
      setGrievanceTicketsLoaded(true);
      setMfaVerified(true);
      localStorage.setItem(MFA_KEY, JSON.stringify({ verifiedAt: Date.now() }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown network error';
      setGrievanceTicketsError(`Reports load nahi hue: ${message}`);
    } finally {
      setGrievanceTicketsLoading(false);
    }
  }

  async function logSecurityEvent(eventType: string, actorId: string | null, details: any) {
    await supabase.from('security_logs').insert({ event_type: eventType, actor_id: actorId, details, ip_address: null });
  }

  function openMfaModal(action: (pin: string) => void, actionValidatesPin = true) {
    setPendingAction(action);
    setPendingActionValidatesPin(actionValidatesPin);
    setMfaPin('');
    setMfaError('');
    setMfaModalOpen(true);
  }

  function closeMfaModal() {
    setMfaModalOpen(false);
    setPendingAction(null);
    setPendingActionValidatesPin(true);
  }

  async function handleMfaSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!mfaPin || mfaPin.length !== 4 || !/^\d{4}$/.test(mfaPin)) {
      setMfaError('Enter 4-digit PIN');
      return;
    }
    if (!pendingActionValidatesPin) {
      const action = pendingAction;
      closeMfaModal();
      action?.(mfaPin);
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
    pendingAction?.(mfaPin);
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
    if (loading) return <main id="main-content" tabIndex={-1} className="flex min-h-dvh items-center justify-center bg-deep text-slate-300 safe-bottom"><p role="status" aria-live="polite">Access verify ho raha hai…</p></main>;
    const signInRequired = accessState === 'sign-in-required';
    return (
      <main id="main-content" tabIndex={-1} className="flex min-h-dvh flex-col items-center justify-center bg-deep px-6 text-center text-slate-300 safe-bottom">
        <h1 className="serif mb-3 text-2xl text-gold text-balance">Admin access chahiye</h1>
        <p className="mb-6 max-w-sm text-sm text-slate-400">
          {signInRequired
            ? 'Admin account se sign in karke /admin dobara kholo.'
            : 'Is account ko admin tools dekhne ki permission nahi hai.'}
        </p>
        <a
          href={signInRequired ? '/' : '/dashboard'}
          className="rounded-full bg-white/10 px-6 py-2 text-sm text-white hover:bg-white/20"
        >
          {signInRequired ? 'Sign in karo' : 'Dashboard kholo'}
        </a>
      </main>
    );
  }

  return (
    <>
      <main id="main-content" tabIndex={-1} className="min-h-dvh bg-deep px-6 py-12 text-slate-100 safe-bottom">
        <div className="mx-auto max-w-4xl">
          <h1 className="serif text-3xl text-gold text-balance mb-8">Admin Dashboard</h1>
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
          <section className="mt-12">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="serif text-2xl text-gold">Grievance Reports</h2>
              <button
                type="button"
                onClick={() => openMfaModal((pin) => { void loadGrievanceTickets(pin); }, false)}
                className="rounded-lg bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/20"
              >
                {grievanceTicketsLoaded ? 'Refresh Reports' : 'Review Reports'}
              </button>
            </div>
            {grievanceTicketsError && <p role="alert" className="mb-4 text-sm text-rose-300">{grievanceTicketsError}</p>}
            {grievanceTicketsLoading && <p className="text-sm text-slate-400">Reports load ho rahe hain…</p>}
            {grievanceTicketsLoaded && !grievanceTicketsLoading && grievanceTickets.length === 0 && (
              <p className="text-sm text-slate-400">Koi report nahi mila.</p>
            )}
            <div className="space-y-3">
              {grievanceTickets.map((ticket) => (
                <article key={ticket.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-medium text-white">GRV-{ticket.id.toUpperCase()}</h3>
                    <span className="text-xs text-slate-400">{ticket.status} · {ticket.category}</span>
                  </div>
                  <p className="mt-2 break-all text-sm text-slate-300">{ticket.complainant_email}</p>
                  {ticket.card_slug && (
                    <p className="mt-1 text-sm">
                      Card: <a href={`/c/${encodeURIComponent(ticket.card_slug)}`} className="text-gold hover:underline">{ticket.card_slug}</a>
                    </p>
                  )}
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm text-slate-200">{ticket.details}</p>
                  <p className="mt-3 text-xs text-slate-400">
                    Acknowledgement target:{' '}
                    {new Intl.DateTimeFormat('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: 'Asia/Kolkata',
                    }).format(new Date(ticket.sla_deadline))}{' '}
                    IST
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>
      {mfaModalOpen && (
        <dialog ref={mfaDialogRef} aria-labelledby="admin-pin-title" aria-describedby="admin-pin-description" className="m-auto max-h-[90dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-slate-900 p-6 text-slate-100 shadow-2xl" onClose={closeMfaModal}>
            <h2 id="admin-pin-title" className="text-lg font-display text-gold mb-4">Admin PIN Zaroori Hai</h2>
            <p id="admin-pin-description" className="text-sm text-slate-300 mb-4">Apna 4-digit admin PIN daal ke action confirm karo.</p>
            <form onSubmit={handleMfaSubmit} className="space-y-4">
              <input
                type="password"
                name="admin-pin"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                required
                value={mfaPin}
                onChange={e => setMfaPin(e.target.value)}
                placeholder="••••"
                autoComplete="one-time-code"
                spellCheck={false}
                aria-describedby={mfaError ? 'admin-pin-error' : undefined}
                className="w-full text-center tracking-widest text-2xl rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white focus:border-gold"
                aria-label="Enter 4-digit admin PIN"
              />
              {mfaError && <p id="admin-pin-error" role="alert" className="text-xs text-rose-400 text-center">{mfaError}</p>}
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={closeMfaModal} className="px-4 py-2 rounded-lg bg-white/10 text-slate-200 hover:bg-white/20">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blood text-white hover:bg-blood-dark">
                  Verify Karo
                </button>
              </div>
            </form>
        </dialog>
      )}
    </>
  );
}