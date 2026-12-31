import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { compressImage } from '../lib/compressImage';
import { uploadImageToR2 } from '../lib/r2Upload';
import { nanoid } from 'nanoid';
import { AUDIO_TRACKS } from '../config/audioTracks';

export default function Editor({ onBack }: { onBack: () => void }) {
  const [title, setTitle] = useState('For You, Always');
  const [layoutOrder, setLayoutOrder] = useState<'wish_first' | 'memories_first'>('wish_first');
  const [page1Text, setPage1Text] = useState('This moment is for you');
  const [wishText, setWishText] = useState('');
  const [memoryText, setMemoryText] = useState('');
  const [promiseText, setPromiseText] = useState('');
  const [closingText, setClosingText] = useState('Forever yours');
  const [passcode, setPasscode] = useState('');
  const [enablePasscode, setEnablePasscode] = useState(false);
  const [enableBgMusic, setEnableBgMusic] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null);
  const [pagePhotos, setPagePhotos] = useState<Record<number, File | null>>({});
  const [pagePreviews, setPagePreviews] = useState<Record<number, string | null>>({});
  const [showCheckout, setShowCheckout] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoConsentGiven, setPhotoConsentGiven] = useState(false);

  async function handlePhotoSelect(pageIndex: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file);
    setPagePhotos((p) => ({ ...p, [pageIndex]: compressed }));
    setPagePreviews((p) => ({ ...p, [pageIndex]: URL.createObjectURL(compressed) }));
  }

  // Mock function — easy to swap for real Razorpay
  async function processPayment(cardId: string) {
    console.log('Processing payment for:', cardId);
    // TODO: Phase 3 - Call Razorpay Edge Function
    const { error } = await supabase
      .from('cards')
      .update({ status: 'paid' })
      .eq('id', cardId);

    if (error) throw error;
    alert('Payment successful! Letter is now live.');
    onBack();
  }

  async function handleSave(status: 'draft' | 'paid') {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('Please sign in first.');
      setSaving(false);
      return;
    }

    // Self-healing profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .single();

    if (!profile) {
      const { error: profileError } = await supabase.from('profiles').insert({
        id: user.id,
        display_name: user.email?.split('@')[0] || 'Sender',
        is_adult_confirmed: true,
      });
      if (profileError) {
        alert('Profile sync error.');
        setSaving(false);
        return;
      }
    }

    const shareSlug = nanoid(10);

    // Photo consent: sender must confirm right/consent to upload receiver's photos
    const hasAnyPhoto = Object.values(pagePhotos).some(Boolean);
    if (hasAnyPhoto && !photoConsentGiven) {
      alert('Please confirm photo consent: I confirm I have the right/consent to upload these photos of the receiver.');
      setSaving(false);
      return;
    }

    // Upload per-page photos to R2
    const pageKeys: Record<number, string | null> = {};
    for (const [idx, file] of Object.entries(pagePhotos)) {
      if (!file) continue;
      try {
        pageKeys[Number(idx)] = await uploadImageToR2(file, shareSlug);
      } catch (err) {
        console.error('Image upload failed for page', idx, err);
        pageKeys[Number(idx)] = null;
      }
    }

    const pagesJson = {
      p1: { text: page1Text, photoKey: pageKeys[1] || null },
      p2: { text: wishText, photoKey: pageKeys[2] || null },
      p3: { text: memoryText, photoKey: pageKeys[3] || null },
      p4: { text: promiseText, photoKey: pageKeys[4] || null },
      p5: { text: closingText, photoKey: pageKeys[5] || null },
    };

    const { data: newCard, error } = await supabase.from('cards').insert({
      owner_id: user.id,
      share_slug: shareSlug,
      title,
      layout_order: layoutOrder,
      pages_json: pagesJson,
      status: 'draft',
      passcode_hash: enablePasscode && passcode.length === 4 ? (await supabase.rpc('hash_passcode', { p_pin: passcode })).data : null,
      unlocked_addons: [
        ...(enablePasscode ? ['passcode_lock'] : []),
        ...(enableBgMusic && selectedTrack ? ['bg_music'] : []),
      ],
      music_track_id: enableBgMusic && selectedTrack ? selectedTrack : null,
    }).select('id').single();

    setSaving(false);
    if (error) {
      alert('Failed to save card: ' + error.message);
    } else {
      if (status === 'paid') {
        setShowCheckout(true);
        // Store current card ID in a ref or state if needed for checkout
        (window as any)._pendingCardId = newCard.id;
      } else {
        alert('Letter saved as draft!');
        onBack();
      }
    }
  }

  return (
    <div className="min-h-dvh bg-deep px-6 py-12 text-slate-100">
      {/* Checkout Drawer */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-white/10 rounded-2xl p-6 shadow-2xl">
            <h2 className="text-xl font-display text-gold mb-4">Complete your letter</h2>
            <div className="space-y-3 p-4 bg-slate-900/50 rounded-lg border border-slate-700 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Letter (5 pages, photos, music)</span>
                <span className="text-white">₹149</span>
              </div>
              <div className="flex justify-between text-sm text-slate-400">
                <span>Expires in 30 days</span>
                <span>No auto-renewal</span>
              </div>
              <p className="text-xs text-slate-400">
                Refunds within 7 days if letter not opened. See{' '}
                <a href="/refunds" className="underline text-gold">Refund Policy</a>.
              </p>
            </div>
            <button
              onClick={() => processPayment((window as any)._pendingCardId)}
              className="w-full rounded-full bg-blood py-3 font-semibold text-white hover:bg-blood-dark"
            >
              Pay ₹149 with UPI
            </button>
            <button
              onClick={() => { setShowCheckout(false); onBack(); }}
              className="w-full mt-3 text-slate-400 text-sm"
            >
              Maybe later
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-8">
          <h1 className="serif text-2xl text-gold">Guided Letter Editor</h1>
          <button type="button" onClick={onBack} className="text-sm text-slate-400 hover:text-white">
            Cancel
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Letter Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white focus:outline-none focus:border-gold"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Layout Order</label>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setLayoutOrder('wish_first')}
                className={`flex-1 rounded-xl p-3 border text-sm font-medium transition ${
                  layoutOrder === 'wish_first' ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                Wish First, then Memories
              </button>
              <button
                type="button"
                onClick={() => setLayoutOrder('memories_first')}
                className={`flex-1 rounded-xl p-3 border text-sm font-medium transition ${
                  layoutOrder === 'memories_first' ? 'border-neon bg-neon/10 text-neon' : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                Memories First, then Wish
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Cover Greeting (Page 1)</label>
            <input
              type="text"
              value={page1Text}
              onChange={(e) => setPage1Text(e.target.value)}
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">The Wish (Page 2)</label>
            <textarea
              rows={3}
              value={wishText}
              onChange={(e) => setWishText(e.target.value)}
              placeholder="What do you wish for them?"
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">The Memory (Page 3)</label>
            <textarea
              rows={3}
              value={memoryText}
              onChange={(e) => setMemoryText(e.target.value)}
              placeholder="Share a quiet or joyful memory..."
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">The Promise (Page 4)</label>
            <textarea
              rows={3}
              value={promiseText}
              onChange={(e) => setPromiseText(e.target.value)}
              placeholder="Your promise..."
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Closing (Page 5)</label>
            <input
              type="text"
              value={closingText}
              onChange={(e) => setClosingText(e.target.value)}
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white"
            />
          </div>

          <div className="rounded-xl bg-white/5 p-4 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-slate-300">Photo Consent</label>
              <input
                type="checkbox"
                checked={photoConsentGiven}
                onChange={(e) => setPhotoConsentGiven(e.target.checked)}
                className="h-4 w-4 rounded accent-blood"
              />
            </div>
            <p className="text-xs text-slate-400">
              I confirm I have the right / consent to upload these photos of the receiver.
            </p>
          </div>

          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="relative">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-300">Photo for Page {n} (optional)</label>
                <span className="text-xs px-2 py-0.5 bg-gold/20 text-gold rounded-full font-medium">Page {n}</span>
              </div>
              <div className="relative aspect-[4/3] rounded-xl border-2 border-dashed border-white/20 bg-white/5 overflow-hidden">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoSelect(n, e)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-slate-400 pointer-events-none">
                  <svg className="w-10 h-10 mx-auto mb-2 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm">Tap to upload</span>
                  <span className="text-xs">4:3 aspect ratio recommended</span>
                </div>
                {pagePreviews[n] && (
                  <>
                    <img
                      src={pagePreviews[n]!}
                      alt={`Page ${n} preview`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2 z-10">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold">✓</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}

          <div className="rounded-xl bg-white/5 p-4 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-slate-300">Protect with 4-Digit PIN</label>
              <input
                type="checkbox"
                checked={enablePasscode}
                onChange={(e) => setEnablePasscode(e.target.checked)}
                className="h-4 w-4 rounded accent-blood"
              />
            </div>
            {enablePasscode && (
              <input
                type="password"
                maxLength={4}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter 4-digit PIN"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2 text-sm text-white tracking-widest"
              />
            )}
          </div>

          <div className="rounded-xl bg-white/5 p-4 border border-white/10 mt-4">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-slate-300">Add Background Music</label>
              <input
                type="checkbox"
                checked={enableBgMusic}
                onChange={(e) => setEnableBgMusic(e.target.checked)}
                className="h-4 w-4 rounded accent-blood"
              />
            </div>
            {enableBgMusic && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 mb-1">Choose one licensed romantic instrumental loop:</p>
                <div className="flex flex-wrap gap-3">
                  {AUDIO_TRACKS.map((t) => (
                    <div key={t.id} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedTrack(t.id)}
                        className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl border text-xs text-sm font-medium transition ${
                          selectedTrack === t.id
                            ? 'border-gold bg-gold/10 text-gold'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.label}
                        <span className="text-[10px] text-slate-400">{t.mood}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const { data } = await supabase.functions.invoke('r2-get-url', {
                            body: { r2Key: t.r2Key },
                          });
                          if (data?.signedUrl) {
                            const audio = new Audio(data.signedUrl);
                            audio.play().catch(() => {});
                          }
                        }}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-400 hover:text-gold transition"
                        aria-label={`Preview ${t.label}`}
                      >
                        ▶
                      </button>
                    </div>
                  ))}
                </div>
                {!selectedTrack && (
                  <p className="text-xs text-rose-400">Please select a track.</p>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="flex-1 rounded-full bg-white/10 py-3 font-semibold text-white transition hover:bg-white/20"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('paid')}
              className="flex-1 rounded-full bg-blood py-3 font-semibold text-white transition hover:bg-blood-dark"
            >
              {saving ? 'Saving...' : 'Save & Continue to Checkout'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
