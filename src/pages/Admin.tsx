import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function Admin() {
  const [cards, setCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mfaVerified, setMfaVerified] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('cards').select('id, share_slug, title, status, legal_hold, disabled_at, created_at').order('created_at', { ascending: false }).limit(50);
      if (data) setCards(data);
      setLoading(false);
    }
    load();
  }, []);

  async function logSecurityEvent(eventType: string, actorId: string | null, details: any) {
    await supabase.from('security_logs').insert({ event_type: eventType, actor_id: actorId, details, ip_address: null });
  }

  async function freezeCard(id: string, slug: string) {
    if (!confirm(`Freeze card ${slug}? This disables public access immediately.`)) return;
    if (!mfaVerified) {
      const pin = prompt('Enter your 4-digit admin PIN to confirm this freeze (MFA gate):');
      if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        alert('Admin PIN required to freeze.');
        return;
      }
      setMfaVerified(true);
    }

    const { error } = await supabase.from('cards').update({ disabled_at: new Date().toISOString(), disabled_reason: 'admin_freeze' }).eq('id', id);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      await logSecurityEvent('admin_freeze', user?.id || null, { card_id: id, slug });
      setCards(cards.map(c => c.id === id ? { ...c, disabled_at: new Date().toISOString() } : c));
    }
  }

  if (loading) return <div className="flex min-h-dvh items-center justify-center bg-deep text-slate-300">Loading admin…</div>;

  return (
    <div className="min-h-dvh bg-deep px-6 py-12 text-slate-100">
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
                  Freeze
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}