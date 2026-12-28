import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { toIST } from '../lib/dateIst';

type Card = {
  id: string;
  title: string;
  share_slug: string;
  status: 'draft' | 'paid' | 'expired';
  unlock_at: string | null;
  expires_at: string | null;
  created_at: string;
};

export default function Dashboard({ onNewCard, onEditCard }: { onNewCard: () => void; onEditCard: (cardId: string) => void }) {
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setUserEmail(user.email || 'Sender');

      const { data, error } = await supabase
        .from('cards')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setCards(data);
      }
      setLoading(false);
    }
    loadData();
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.reload();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this letter permanently? Media will be purged.')) return;
    const { error } = await supabase.from('cards').delete().eq('id', id);
    if (!error) {
      setCards(cards.filter(c => c.id !== id));
    } else {
      alert('Failed to delete card.');
    }
  }

  async function handleDeleteAccount() {
    if (!confirm('Delete your account and all letters? Registration metadata retained 180 days per IT Rules.')) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('cards').delete().eq('owner_id', user.id);
    await supabase.from('profiles').update({ deleted_at: new Date().toISOString() }).eq('id', user.id);
    await supabase.auth.signOut();
    window.location.reload();
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-deep text-slate-300">
        Loading dashboard…
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-deep px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-6 mb-8">
          <div>
            <h1 className="serif text-3xl text-gold">Sender Dashboard</h1>
            <p className="text-sm text-slate-400">Signed in as {userEmail}</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onNewCard}
              className="rounded-full bg-blood px-4 py-2 text-sm font-semibold text-white transition hover:bg-blood-dark"
            >
              + New Letter
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-full bg-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/20"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="rounded-full bg-rose-500/10 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/20"
            >
              Delete Account
            </button>
          </div>
        </div>

        {cards.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <p className="text-xl mb-4">You haven't created any letters yet.</p>
            <button
              type="button"
              onClick={onNewCard}
              className="rounded-full bg-blood px-6 py-3 font-semibold text-white"
            >
              Create Your First Letter
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {cards.map((c) => (
              <div key={c.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl bg-white/5 p-6 border border-white/10">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="font-display text-xl text-white">{c.title}</h2>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium uppercase ${
                      c.status === 'paid' ? 'bg-emerald-500/20 text-emerald-300' :
                      c.status === 'expired' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Slug: <code className="text-gold">/c/{c.share_slug}</code> · Created: {toIST(c.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onEditCard(c.id)}
                    className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/20"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/c/${c.share_slug}`);
                      alert('Share link copied to clipboard!');
                    }}
                    className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/20"
                  >
                    Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
