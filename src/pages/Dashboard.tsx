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

type Reply = {
  id: string;
  reaction: string;
  note: string | null;
  created_at: string;
};

export default function Dashboard({ onNewCard, onEditCard }: { onNewCard: () => void; onEditCard: (cardId: string) => void }) {
  const [cards, setCards] = useState<Card[]>([]);
  const [replies, setReplies] = useState<Record<string, Reply[]>>({});
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [repliesModal, setRepliesModal] = useState<{ cardId: string; title: string; replies: Reply[] } | null>(null);
  const [deleteCardId, setDeleteCardId] = useState<string | null>(null);
  const [deleteAccountConfirm, setDeleteAccountConfirm] = useState(false);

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
        // Fetch replies for all cards
        const cardIds = data.map(c => c.id);
        const { data: repliesData } = await supabase
          .from('card_replies')
          .select('card_id, id, reaction, note, created_at')
          .in('card_id', cardIds)
          .order('created_at', { ascending: false });

        if (repliesData) {
          const grouped: Record<string, Reply[]> = {};
          for (const r of repliesData) {
            if (!grouped[r.card_id]) grouped[r.card_id] = [];
            grouped[r.card_id].push(r);
          }
          setReplies(grouped);
        }
      }
      setLoading(false);
    }
    loadData();
  }, []);

  useEffect(() => {
    if (deleteCardId) {
      const dialog = document.getElementById('deleteCardModal') as HTMLDialogElement;
      dialog?.showModal();
    } else {
      const dialog = document.getElementById('deleteCardModal') as HTMLDialogElement;
      dialog?.close();
    }
  }, [deleteCardId]);

  useEffect(() => {
    if (deleteAccountConfirm) {
      const dialog = document.getElementById('deleteAccountModal') as HTMLDialogElement;
      dialog?.showModal();
    } else {
      const dialog = document.getElementById('deleteAccountModal') as HTMLDialogElement;
      dialog?.close();
    }
  }, [deleteAccountConfirm]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.reload();
  }

  async function handleDelete(id: string) {
    setDeleteCardId(id);
  }

  async function confirmDeleteCard() {
    if (!deleteCardId) return;
    const { error } = await supabase.from('cards').delete().eq('id', deleteCardId);
    if (!error) {
      setCards(cards.filter(c => c.id !== deleteCardId));
    } else {
      alert('Failed to delete card.');
    }
    setDeleteCardId(null);
  }

  async function handleDeleteAccount() {
    setDeleteAccountConfirm(true);
  }

  async function confirmDeleteAccount() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('cards').delete().eq('owner_id', user.id);
    await supabase.from('profiles').update({ deleted_at: new Date().toISOString() }).eq('id', user.id);
    await supabase.auth.signOut();
    window.location.reload();
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-deep text-slate-300 safe-bottom">
        Aapke khat load ho rahe hain…
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-deep px-6 py-12 text-slate-100 safe-bottom">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-6 mb-8">
          <div>
            <h1 className="serif text-3xl text-gold">Mere Khat</h1>
            <p className="text-sm text-slate-400">Sign in: {userEmail}</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onNewCard}
              className="rounded-full bg-blood px-4 py-2 text-sm font-semibold text-white transition hover:bg-blood-dark"
            >
              + Naya Khat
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
              Account Delete Karo
            </button>
          </div>
        </div>

        {cards.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <p className="text-xl mb-4">Abhi tak koi khat nahi bana hai.</p>
            <button
              type="button"
              onClick={onNewCard}
              className="rounded-full bg-blood px-6 py-3 font-semibold text-white"
            >
              Apna Pehla Khat Banao
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {cards.map((c) => {
                const cardReplies = replies[c.id] || [];
                const hasReplies = cardReplies.length > 0;
                return (
                  <div key={c.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl bg-white/5 p-6 border border-white/10">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h2 className="font-display text-xl text-white">{c.title}</h2>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium uppercase ${
                          c.status === 'paid' ? 'bg-emerald-500/20 text-emerald-300' :
                          c.status === 'expired' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                        }`}>
                          {c.status === 'paid' ? 'Khula' : c.status === 'expired' ? 'Band' : 'Adhura'}
                        </span>
                        {hasReplies && (
                          <button
                            type="button"
                            onClick={() => setRepliesModal({ cardId: c.id, title: c.title, replies: cardReplies })}
                            className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-gold/20 text-gold hover:bg-gold/30 transition"
                          >
                            💌 {cardReplies.length} {cardReplies.length === 1 ? 'jawab' : 'jawab'}
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        Link: <code className="text-gold">/c/{c.share_slug}</code> · Bana: {toIST(c.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-stretch self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onEditCard(c.id)}
                    className="rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/20 min-h-[44px]"
                  >
                    Khat Edit Karo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/c/${c.share_slug}`);
                      alert('Share link copy ho gaya!');
                    }}
                    className="rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/20 min-h-[44px]"
                  >
                    Link Copy Karo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/c/${c.share_slug}`;
                      const text = `💌 Kisi ne aapke liye khat likha hai. Kholne ke liye tap karo: ${url}`;
                      const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
                      window.open(waUrl, '_blank', 'noopener,noreferrer');
                    }}
                    className="rounded-lg bg-green-600/10 px-3 py-2 text-xs font-medium text-green-400 hover:bg-green-600/20 min-h-[44px]"
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 min-h-[44px]"
                  >
                    Khat Delete Karo
                  </button>
                </div>
              </div>
            )})}
          </div>
        )}
      </div>

      {repliesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setRepliesModal(null)}>
          <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-2xl p-6 text-slate-100" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg text-gold">{repliesModal.title} ke jawab</h3>
              <button type="button" onClick={() => setRepliesModal(null)} className="text-slate-400 hover:text-slate-200">✕</button>
            </div>
            {repliesModal.replies.length === 0 ? (
              <p className="text-slate-400 text-center py-4">Abhi koi jawab nahi aaya.</p>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-3">
                {repliesModal.replies.map((r) => (
                  <div key={r.id} className="bg-white/5 rounded-lg p-3 border border-white/10">
                    <div className="flex items-center gap-2 text-sm mb-1">
                      <span className="text-lg">{r.reaction}</span>
                      <span className="text-slate-400">{toIST(r.created_at)}</span>
                    </div>
                    {r.note && <p className="text-slate-300 text-sm">{r.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {deleteCardId && (
        <dialog id="deleteCardModal" className="w-full max-w-md bg-white/5 border border-white/10 rounded-2xl p-6 text-slate-100" onClose={() => setDeleteCardId(null)}>
          <h3 className="font-display text-lg text-gold mb-4">Khat Delete Karna Hai?</h3>
          <p className="text-slate-300 mb-6">Ye khat aur uski saari media hamesha ke liye delete ho jayegi. Ye undo nahi ho sakta.</p>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setDeleteCardId(null)} className="rounded-lg bg-white/10 px-4 py-2 text-sm text-slate-200 hover:bg-white/20">
              Cancel
            </button>
            <button type="button" onClick={confirmDeleteCard} className="rounded-lg bg-rose-500/20 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/40">
              Hamesha ke liye Delete Karo
            </button>
          </div>
        </dialog>
      )}

      {deleteAccountConfirm && (
        <dialog id="deleteAccountModal" className="w-full max-w-md bg-white/5 border border-white/10 rounded-2xl p-6 text-slate-100" onClose={() => setDeleteAccountConfirm(false)}>
          <h3 className="font-display text-lg text-gold mb-4">Account Delete Karna Hai?</h3>
          <p className="text-slate-300 mb-6">Aapka account aur saare khat hamesha ke liye delete ho jayenge. Registration metadata IT Rules ke hisaab se 180 din tak rakha jayega. Ye undo nahi ho sakta.</p>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setDeleteAccountConfirm(false)} className="rounded-lg bg-white/10 px-4 py-2 text-sm text-slate-200 hover:bg-white/20">
              Cancel
            </button>
            <button type="button" onClick={confirmDeleteAccount} className="rounded-lg bg-rose-500/20 px-4 py-2 text-sm text-rose-300 hover:bg-rose-500/40">
              Account Delete Karo
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
