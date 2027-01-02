import { useState, useEffect, useRef } from 'react';
import SealedCountdown from '../components/viewer/SealedCountdown';
import Page1 from '../components/viewer/Page1';
import Page2 from '../components/viewer/Page2';
import Page3 from '../components/viewer/Page3';
import Page4 from '../components/viewer/Page4';
import Page5 from '../components/viewer/Page5';
import AudioBar from '../components/viewer/AudioBar';
import { DUMMY_CARD, type CardContent } from '../types';
import { supabase } from '../lib/supabase';

const PAGES = { 1: Page1, 2: Page2, 3: Page3, 4: Page4, 5: Page5 };

export default function CardViewer({ slug, onBack }: { slug?: string; onBack: () => void }) {
  const [card, setCard] = useState<any>(null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [passcode, setPasscode] = useState('');
  const [passcodeRequired, setPasscodeRequired] = useState(false);
  const [replyReaction, setReplyReaction] = useState('❤️');
  const [replyNote, setReplyNote] = useState('');
  const [replySent, setReplySent] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const touchStart = useRef<number | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([null, null, null, null, null]);

  // Swipe handlers
  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      touchStart.current = e.touches[0].clientX;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStart.current) return;
      const touchEnd = e.changedTouches[0].clientX;
      const distance = touchStart.current - touchEnd;

      // Swipe right to go back (distance < -70)
      if (distance < -70) onBack();
      touchStart.current = null;
    };

    window.addEventListener('touchstart', handleTouchStart);
    window.addEventListener('touchend', handleTouchEnd);
    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onBack]);

  async function fetchCard(enteredPasscode?: string) {
    if (!slug) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.rpc('get_public_card', {
      p_slug: slug,
      p_passcode: enteredPasscode || null,
    });

    if (error) {
      setErrorMsg(error.message);
    } else if (data) {
      if (data.status === 'unlocked') {
        setCard(data);
        setPasscodeRequired(false);
      } else if (data.status === 'passcode_required') {
        setPasscodeRequired(true);
      } else if (data.status === 'locked') {
        setCard({ locked: true, unlock_at: data.unlock_at, title: data.title });
      } else if (data.status === 'expired') {
        setErrorMsg('This letter is closed.');
      } else if (data.status === 'disabled' || data.status === 'not_found') {
        setErrorMsg(data.reason || 'This letter is unavailable.');
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchCard();
  }, [slug]);

  // Track current page based on scroll position
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = pageRefs.current.indexOf(entry.target as HTMLDivElement);
            if (index >= 0) setCurrentPage(index + 1);
          }
        });
      },
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 }
    );

    pageRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  async function handlePasscodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetchCard(passcode);
    setLoading(false);
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!slug) return;
    // Get card id first
    const { data: cardData } = await supabase.from('cards').select('id').eq('share_slug', slug).single();
    if (!cardData) return;

    const { error } = await supabase.from('card_replies').insert({
      card_id: cardData.id,
      reaction: replyReaction,
      note: replyNote,
    });

    if (error) {
      alert('Reply bhejne mein error: ' + error.message);
    } else {
      setReplySent(true);
    }
  }

  if (loading) {
    return (
      <main id="main-content" tabIndex={-1} className="flex min-h-dvh items-center justify-center bg-deep text-slate-300 safe-bottom">
        <p role="status" aria-live="polite">Sealed letter khul raha hai…</p>
      </main>
    );
  }

  if (errorMsg) {
    return (
      <main id="main-content" tabIndex={-1} className="flex min-h-dvh flex-col items-center justify-center bg-deep px-6 text-center text-slate-300 safe-bottom">
        <h1 className="serif text-2xl text-gold text-balance mb-2">Unavailable</h1>
        <p className="text-sm text-slate-400 mb-6">{errorMsg}</p>
        <button onClick={onBack} className="rounded-full bg-white/10 px-6 py-2 text-sm text-white">
          Wapas Jao
        </button>
      </main>
    );
  }

  // Passcode prompt screen
  if (passcodeRequired) {
    return (
      <main id="main-content" tabIndex={-1} className="flex min-h-dvh flex-col items-center justify-center bg-deep px-6 text-center safe-bottom">
        <form onSubmit={handlePasscodeSubmit} className="max-w-sm w-full bg-white/5 p-8 rounded-2xl border border-white/10">
          <h1 className="serif text-2xl text-gold text-balance mb-2">Protected Letter</h1>
          <p className="text-sm text-slate-300 mb-6">4-digit PIN daal ke letter kholo.</p>
          <input
            type="password"
            name="passcode"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            required
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="••••"
            autoComplete="one-time-code"
            className="w-full text-center tracking-widest text-2xl rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white mb-2 focus:border-gold"
            aria-label="4-digit PIN daalo"
          />
          <p className="text-xs text-slate-400 mb-4 text-center">4-digit PIN daalo</p>
          <button type="submit" className="w-full rounded-full bg-blood py-3 font-semibold text-white hover:bg-blood-dark">
            Letter Kholo
          </button>
        </form>
      </main>
    );
  }

  // If viewing via slug and card is locked
  if (card?.locked) {
    return (
      <main id="main-content" tabIndex={-1} className="relative min-h-dvh bg-deep safe-bottom">
        <SealedCountdown unlockAt={card.unlock_at} />
        <button onClick={onBack} className="fixed right-4 top-4 z-20 rounded-full bg-white/10 px-3 py-1 text-sm text-white">
          Wapas
        </button>
      </main>
    );
  }

  // Determine content to render (real card from DB or fallback dummy card)
  const rawPages = card?.pages_json || {
    p1: { text: DUMMY_CARD.pages[0].text, caption: DUMMY_CARD.pages[0].caption },
    p2: { text: DUMMY_CARD.pages[1].text, title: DUMMY_CARD.pages[1].title },
    p3: { text: DUMMY_CARD.pages[2].text, title: DUMMY_CARD.pages[2].title },
    p4: { text: DUMMY_CARD.pages[3].text, title: DUMMY_CARD.pages[3].title },
    p5: { title: DUMMY_CARD.pages[4].title, text: DUMMY_CARD.pages[4].text, caption: DUMMY_CARD.pages[4].caption },
  };

  const pagesArray = [
    { text: rawPages.p1?.text || 'For You', caption: rawPages.p1?.caption || 'Open when ready', photoKey: rawPages.p1?.photoKey },
    { title: rawPages.p2?.title || 'The Wish', text: rawPages.p2?.text || '', photoKey: rawPages.p2?.photoKey },
    { title: rawPages.p3?.title || 'The Memory', text: rawPages.p3?.text || '', photoKey: rawPages.p3?.photoKey },
    { title: rawPages.p4?.title || 'The Promise', text: rawPages.p4?.text || '', photoKey: rawPages.p4?.photoKey },
    { title: rawPages.p5?.title || 'Hamesha Tumhara', text: rawPages.p5?.text || 'Har naye kal mein, tumhe phir se chununga.', caption: rawPages.p5?.caption || 'Pyaar ke saath', photoKey: rawPages.p5?.photoKey },
  ];
  const reportUrl = slug
    ? `/grievance?card=${encodeURIComponent(`${window.location.origin}/c/${slug}`)}`
    : '/grievance';

  return (
    <main id="main-content" tabIndex={-1} className="relative min-h-dvh bg-deep safe-bottom">
      <div className="relative z-10">
        {pagesArray.map((p, i) => {
          const Comp = PAGES[(i + 1) as 1 | 2 | 3 | 4 | 5];
          return (
            <div key={i} ref={(el) => { pageRefs.current[i] = el; }}>
              <Comp content={p} slug={slug} passcode={passcode} />
            </div>
          );
        })}

        {/* Receiver Reply Section */}
        <section className="flex min-h-[50dvh] flex-col items-center justify-center bg-deep px-6 py-16 text-center border-t border-white/10">
          <div className="max-w-md w-full bg-white/5 p-8 rounded-2xl border border-white/10">
            <h3 className="serif text-2xl text-gold mb-2">Reply Chhodo</h3>
            <p className="text-sm text-slate-300 mb-6">Apna reaction ya note sender ko bhejo.</p>
            <p className="text-xs text-slate-400 mb-4">Reply karke aap hamare <a href="/privacy" className="text-gold hover:underline">Privacy Notice / Gopniyata</a> se agree karte hain.</p>
            {replySent ? (
              <p role="status" aria-live="polite" className="text-emerald-400 font-medium">Aapka reply pyaar se bhej diya gaya! ❤️</p>
            ) : (
              <form onSubmit={handleSendReply} className="space-y-4">
                <div className="flex justify-center gap-4 text-2xl">
                  {[
                    { emoji: '❤️', label: 'Pyaar' },
                    { emoji: '✨', label: 'Chamak' },
                    { emoji: '🥺', label: 'Emotional' },
                    { emoji: '🌹', label: 'Gulaab' },
                  ].map(({ emoji, label }) => (
                    <button
                      type="button"
                      key={emoji}
                      onClick={() => setReplyReaction(emoji)}
                      aria-label={`${label} reaction bhejo`}
                      aria-pressed={replyReaction === emoji}
                      className={`p-2 rounded-xl transition ${replyReaction === emoji ? 'bg-white/25 scale-110' : 'bg-white/5 hover:bg-white/10'}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <textarea
                  name="reply"
                  rows={2}
                  maxLength={240}
                  placeholder="Chhota reply likho (max 240 chars)…"
                  aria-label="Chhota reply (max 240 characters)"
                  autoComplete="off"
                  value={replyNote}
                  onChange={(e) => setReplyNote(e.target.value)}
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-white focus:border-gold"
                />
                <button type="submit" className="w-full rounded-full bg-blood py-2.5 font-semibold text-sm text-white hover:bg-blood-dark">
                  Reply Bhejo
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
      {/* Page progress indicator */}
      <div
        role="progressbar"
        aria-label="Khat ka page progress"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={currentPage}
        className="fixed bottom-16 left-1/2 -translate-x-1/2 flex gap-1 z-20 safe-bottom"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            aria-hidden="true"
            className={`w-2 h-2 rounded-full transition-colors ${
              n === currentPage ? 'bg-gold' : 'bg-white/30'
            }`}
          />
        ))}
      </div>
      <AudioBar slug={slug} passcode={passcode} enabled={Boolean(card?.unlocked_addons?.includes('bg_music'))} defaultTrackId={card?.music_track_id || null} />
      {/* Report Abuse link for IT Rules compliance */}
      <a
        href={reportUrl}
        className="fixed left-4 top-10 z-20 rounded-full bg-white/5 px-2 py-0.5 text-[10px] backdrop-blur text-slate-500 hover:text-white"
      >
        Report Abuse
      </a>
      <button
        type="button"
        onClick={onBack}
        className="fixed left-4 top-4 z-20 text-sm text-slate-400 hover:text-white transition-colors"
      >
        ← Back
      </button>
    </main>
  );
}
