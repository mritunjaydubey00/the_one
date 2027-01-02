import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { compressImage } from '../lib/compressImage';
import { uploadImageToR2 } from '../lib/r2Upload';
import { nanoid } from 'nanoid';
import { AUDIO_TRACKS } from '../config/audioTracks';

const STEPS = [
  { id: 1, label: 'Cover', key: 'p1' },
  { id: 2, label: 'Ichha', key: 'p2' },
  { id: 3, label: 'Yaad', key: 'p3' },
  { id: 4, label: 'Vada', key: 'p4' },
  { id: 5, label: 'Alvida', key: 'p5' },
  { id: 6, label: 'Extra', key: 'extras' },
] as const;

const PROMPT_CHIPS: Record<string, string[]> = {
  p1: ['Tumse pyaar...', 'Tumhe liye...', 'Ek letter...'],
  p2: ['Main ichha karta hoon...', 'Mere hope...', 'Tumhamesha...'],
  p3: ['Main yaad karta hoon...', 'Wo din humne...', 'Wo pal...'],
  p4: ['Main vada karta hoon...', 'Main hamesha...', 'Mera vada...'],
  p5: ['Tumhare liye...', 'Poori mohabbat...', 'Hamesha tak...'],
};

const DRAFT_KEY = 'editor_draft_v1';

type StepId = 1 | 2 | 3 | 4 | 5 | 6;

interface PageData {
  text: string;
  photoKey: string | null;
  photoFile: File | null;
  photoPreview: string | null;
}

interface DraftData {
  title: string;
  layoutOrder: 'wish_first' | 'memories_first';
  pages: Record<number, PageData>;
  enablePasscode: boolean;
  passcode: string;
  showPasscode: boolean;
  enableBgMusic: boolean;
  selectedTrack: string | null;
  photoConsentGiven: boolean;
  passcodeConsentGiven: boolean;
  musicConsentGiven: boolean;
  step: StepId;
  updatedAt: number;
}

const initialPages: Record<number, PageData> = {
  1: { text: 'This moment is for you', photoKey: null, photoFile: null, photoPreview: null },
  2: { text: '', photoKey: null, photoFile: null, photoPreview: null },
  3: { text: '', photoKey: null, photoFile: null, photoPreview: null },
  4: { text: '', photoKey: null, photoFile: null, photoPreview: null },
  5: { text: 'Forever yours', photoKey: null, photoFile: null, photoPreview: null },
};

function loadDraft(): DraftData | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // Convert photoFile from stored blob URLs back to null (can't serialize Files)
    const pages: Record<number, PageData> = {};
    for (const [k, v] of Object.entries(parsed.pages || {})) {
      pages[Number(k)] = { ...v, photoFile: null, photoPreview: v.photoPreview || null };
    }
    return { ...parsed, pages, updatedAt: parsed.updatedAt || Date.now() };
  } catch {
    return null;
  }
}

function saveDraft(draft: DraftData) {
  try {
    const toStore = { ...draft, pages: {} as Record<number, PageData> };
    for (const [k, v] of Object.entries(draft.pages)) {
      toStore.pages[Number(k)] = { text: v.text, photoKey: v.photoKey, photoPreview: v.photoPreview };
    }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(toStore));
  } catch (e) {
    console.warn('Draft save failed:', e);
  }
}

function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

export default function Editor({ onBack }: { onBack: () => void }) {
  const [draft, setDraft] = useState<DraftData>(() => loadDraft() || {
    title: 'For You, Always',
    layoutOrder: 'wish_first' as const,
    pages: initialPages,
    enablePasscode: false,
    passcode: '',
    showPasscode: false,
    enableBgMusic: false,
    selectedTrack: null,
    photoConsentGiven: false,
    passcodeConsentGiven: false,
    musicConsentGiven: false,
    step: 1,
    updatedAt: Date.now(),
  });
  const [showCheckout, setShowCheckout] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pendingCardId, setPendingCardId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [audioPreview, setAudioPreview] = useState<{ trackId: string; playing: boolean } | null>(null);
  const saveStatusTimer = useRef<number | null>(null);
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | HTMLInputElement | null>>({});
  const checkoutDialogRef = useRef<HTMLDialogElement>(null);
  const previewDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = checkoutDialogRef.current;
    if (showCheckout && pendingCardId && dialog && !dialog.open) dialog.showModal();
    else if ((!showCheckout || !pendingCardId) && dialog?.open) dialog.close();
  }, [showCheckout, pendingCardId]);

  useEffect(() => {
    const dialog = previewDialogRef.current;
    if (previewOpen && dialog && !dialog.open) dialog.showModal();
    else if (!previewOpen && dialog?.open) dialog.close();
  }, [previewOpen]);

  // Auto-save to localStorage on changes
  useEffect(() => {
    if (saveStatus === 'saving' || saveStatus === 'saved') return;
    setSaveStatus('saving');
    if (saveStatusTimer.current) clearTimeout(saveStatusTimer.current);
    saveStatusTimer.current = window.setTimeout(() => {
      saveDraft({ ...draft, updatedAt: Date.now() });
      setSaveStatus('saved');
      saveStatusTimer.current = window.setTimeout(() => setSaveStatus('idle'), 1500);
    }, 800);
    return () => { if (saveStatusTimer.current) clearTimeout(saveStatusTimer.current); };
  }, [draft]);

  function updateDraft(partial: Partial<DraftData>) {
    setDraft(d => ({ ...d, ...partial, updatedAt: Date.now() }));
  }

  function updatePage(pageNum: number, partial: Partial<PageData>) {
    setDraft(d => ({
      ...d,
      pages: { ...d.pages, [pageNum]: { ...d.pages[pageNum], ...partial } },
      updatedAt: Date.now(),
    }));
  }

  async function handlePhotoSelect(pageIndex: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file);
    const preview = URL.createObjectURL(compressed);
    updatePage(pageIndex, { photoFile: compressed, photoPreview: preview });
    // Progressive photo consent
    if (!draft.photoConsentGiven) {
      updateDraft({ photoConsentGiven: true });
    }
  }

  function removePhoto(pageIndex: number) {
    if (draft.pages[pageIndex].photoPreview) {
      URL.revokeObjectURL(draft.pages[pageIndex].photoPreview!);
    }
    updatePage(pageIndex, { photoFile: null, photoPreview: null, photoKey: null });
  }

  function insertPrompt(text: string) {
    const step = STEPS.find(s => s.id === draft.step);
    if (!step || step.id === 6) return;
    const key = step.key;
    const ref = textareaRefs.current[key];
    if (!ref) return;
    const start = ref.selectionStart;
    const end = ref.selectionEnd;
    const newText = ref.value.slice(0, start) + text + ref.value.slice(end);
    ref.value = newText;
    ref.selectionStart = ref.selectionEnd = start + text.length;
    ref.dispatchEvent(new Event('input', { bubbles: true }));
    ref.focus();
  }

  function goToStep(step: StepId) {
    updateDraft({ step });
  }

  function nextStep() {
    if (draft.step < 6) goToStep((draft.step + 1) as StepId);
  }

  function prevStep() {
    if (draft.step > 1) goToStep((draft.step - 1) as StepId);
  }

  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function playAudioPreview(trackId: string) {
    if (audioPreview?.trackId === trackId && audioPreview.playing) {
      audioRef.current?.pause();
      setAudioPreview({ trackId, playing: false });
      return;
    }

    // Stop any existing track
    audioRef.current?.pause();

    const track = AUDIO_TRACKS.find(t => t.id === trackId);
    if (!track) return;
    const { data } = await supabase.functions.invoke('r2-get-url', { body: { r2Key: track.r2Key, preview: true } });
    if (data?.signedUrl) {
      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.onended = () => setAudioPreview(null);
      }
      audioRef.current.src = data.signedUrl;
      audioRef.current.play().catch(() => {});
      setAudioPreview({ trackId, playing: true });
    }
  }

  function copyPin() {
    if (draft.passcode) {
      navigator.clipboard.writeText(draft.passcode);
      alert('PIN clipboard pe copy ho gaya!');
    }
  }

  // Mock payment
  async function processPayment(cardId: string) {
    console.log('Processing payment for:', cardId);
    const { error } = await supabase
      .from('cards')
      .update({ status: 'paid' })
      .eq('id', cardId);
    if (error) throw error;
    alert('Payment successful! Letter ab live hai.');
    clearDraft();
    onBack();
  }

  async function handleSave(status: 'draft' | 'paid') {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      alert('Pehle sign in karo.');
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
        alert('Profile sync error hua.');
        setSaving(false);
        return;
      }
    }

    // Progressive consent checks
    const hasAnyPhoto = Object.values(draft.pages).some(p => p.photoFile);
    if (hasAnyPhoto && !draft.photoConsentGiven) {
      alert('Cover step pe photo consent confirm karo.');
      setSaving(false);
      return;
    }
    if (draft.enablePasscode && !draft.passcodeConsentGiven) {
      alert('Extra step pe PIN consent confirm karo.');
      setSaving(false);
      return;
    }
    if (draft.enableBgMusic && !draft.musicConsentGiven) {
      alert('Extra step pe music consent confirm karo.');
      setSaving(false);
      return;
    }

    const shareSlug = nanoid(10);

    // Upload per-page photos to R2
    const pageKeys: Record<number, string | null> = {};
    for (let i = 1; i <= 5; i++) {
      const file = draft.pages[i].photoFile;
      if (!file) continue;
      try {
        pageKeys[i] = await uploadImageToR2(file, shareSlug);
      } catch (err) {
        console.error('Image upload failed for page', i, err);
        pageKeys[i] = null;
      }
    }

    const pagesJson = {
      p1: { text: draft.pages[1].text, photoKey: pageKeys[1] || null },
      p2: { text: draft.pages[2].text, photoKey: pageKeys[2] || null },
      p3: { text: draft.pages[3].text, photoKey: pageKeys[3] || null },
      p4: { text: draft.pages[4].text, photoKey: pageKeys[4] || null },
      p5: { text: draft.pages[5].text, photoKey: pageKeys[5] || null },
    };

    const { data: newCard, error } = await supabase.from('cards').insert({
      owner_id: user.id,
      share_slug: shareSlug,
      title: draft.title,
      layout_order: draft.layoutOrder,
      pages_json: pagesJson,
      status: 'draft',
      passcode_hash: draft.enablePasscode && draft.passcode.length === 4
        ? (await supabase.rpc('hash_passcode', { p_pin: draft.passcode })).data
        : null,
      unlocked_addons: [
        ...(draft.enablePasscode ? ['passcode_lock'] : []),
        ...(draft.enableBgMusic && draft.selectedTrack ? ['bg_music'] : []),
      ],
      music_track_id: draft.enableBgMusic && draft.selectedTrack ? draft.selectedTrack : null,
    }).select('id').single();

    setSaving(false);
    if (error) {
      alert('Card save failed: ' + error.message);
      setSaveStatus('error');
    } else {
      if (status === 'paid') {
        setPendingCardId(newCard.id);
        setShowCheckout(true);
      } else {
        clearDraft();
        alert('Letter unfinished save ho gaya!');
        onBack();
      }
    }
  }

  // Render current step
  function renderStep() {
    const step = STEPS.find(s => s.id === draft.step)!;
    const page = draft.pages[step.id as 1|2|3|4|5];

    if (step.id <= 5) {
      const chips = PROMPT_CHIPS[step.key] || [];
      return (
        <div className="space-y-6" key={step.id}>
          {/* Text + Photo co-located */}
          <div className="rounded-xl bg-white/5 p-4 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <label htmlFor={`page-text-${step.id}`} className="text-sm font-medium text-slate-300">
                {step.label} (Page {step.id})
              </label>
              <span className="text-xs px-2 py-0.5 bg-gold/20 text-gold rounded-full font-medium">Page {step.id}</span>
            </div>

            {/* Text input */}
            <div className="mb-4">
              <textarea
                id={`page-text-${step.id}`}
                name={`page-${step.id}-text`}
                ref={el => { textareaRefs.current[step.key] = el; }}
                rows={step.id === 1 || step.id === 5 ? 2 : 4}
                value={page.text}
                onChange={e => updatePage(step.id as 1|2|3|4|5, { text: e.target.value })}
                placeholder={step.id === 1 ? 'Cover greeting' : step.id === 5 ? 'Alvida likho' : 'Dil se likho…'}
                className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white focus:border-gold resize-none"
              />
              {/* Prompt chips */}
              {chips.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Writing prompts">
                  {chips.map((chip, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => insertPrompt(chip)}
                      className="px-3 py-1.5 text-xs rounded-full bg-white/10 border border-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Photo upload */}
            <div className="relative aspect-[4/3] rounded-xl border-2 border-dashed border-white/20 bg-white/5 overflow-hidden">
              <input
                type="file"
                name={`page-${step.id}-photo`}
                aria-label={`${step.label} page photo`}
                accept="image/*"
                onChange={e => handlePhotoSelect(step.id as 1|2|3|4|5, e)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={!!page.photoFile}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-slate-400 pointer-events-none">
                <svg aria-hidden="true" className="w-10 h-10 mx-auto mb-2 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-sm">{page.photoFile ? 'Photo added' : 'Tap to add photo'}</span>
                <span className="text-xs">4:3 recommended</span>
              </div>
              {page.photoPreview && (
                <>
                  <img src={page.photoPreview} alt={`Page ${step.id} preview`} width={400} height={300} decoding="async" className="absolute inset-0 w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(step.id as 1|2|3|4|5)}
                    className="absolute top-2 right-2 z-10 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition"
                    aria-label="Remove photo"
                  >
                    ✕
                  </button>
                </>
              )}
            </div>

            {/* Progressive photo consent */}
            {page.photoFile && !draft.photoConsentGiven && (
              <div className="mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                <label className="flex items-center gap-2 text-sm text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    name="photo-consent"
                    onChange={e => updateDraft({ photoConsentGiven: e.target.checked })}
                    className="h-4 w-4 rounded accent-blood"
                  />
                  Main confirm karta hoon ki mere paas receiver ki photo upload karne ka right/consent hai
                </label>
              </div>
            )}
          </div>
        </div>
      );
    }

    // Step 6: Extras (PIN, Music, Layout, Title)
    return (
      <div className="space-y-6" key={6}>
        {/* Title & Layout */}
        <div className="rounded-xl bg-white/5 p-4 border border-white/10 space-y-4">
          <div>
            <label htmlFor="letter-title" className="block text-sm font-medium text-slate-300 mb-2">Letter Title</label>
            <input
              id="letter-title"
              name="title"
              type="text"
              value={draft.title}
              onChange={e => updateDraft({ title: e.target.value })}
              className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-2.5 text-white focus:border-gold"
            />
          </div>
          <div>
            <p id="layout-order-label" className="mb-2 text-sm font-medium text-slate-300">Layout Order</p>
            <div role="group" aria-labelledby="layout-order-label" className="flex gap-4">
              <button
                type="button"
                aria-pressed={draft.layoutOrder === 'wish_first'}
                onClick={() => updateDraft({ layoutOrder: 'wish_first' })}
                className={`flex-1 rounded-xl p-3 border text-sm font-medium transition ${
                  draft.layoutOrder === 'wish_first' ? 'border-gold bg-gold/10 text-gold' : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                Ichha pehle, yaad baad
              </button>
              <button
                type="button"
                aria-pressed={draft.layoutOrder === 'memories_first'}
                onClick={() => updateDraft({ layoutOrder: 'memories_first' })}
                className={`flex-1 rounded-xl p-3 border text-sm font-medium transition ${
                  draft.layoutOrder === 'memories_first' ? 'border-neon bg-neon/10 text-neon' : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                Yaad pehle, ichha baad
              </button>
            </div>
          </div>
        </div>

        {/* PIN Protection */}
        <div className="rounded-xl bg-white/5 p-4 border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <label htmlFor="enable-passcode" className="text-sm font-medium text-slate-300">4-Digit PIN se protect karo</label>
            <input
              id="enable-passcode"
              name="enable-passcode"
              type="checkbox"
              checked={draft.enablePasscode}
              onChange={e => {
                updateDraft({ enablePasscode: e.target.checked });
                if (e.target.checked && !draft.passcodeConsentGiven) {
                  // consent will be asked below
                }
              }}
              className="h-4 w-4 rounded accent-blood"
            />
          </div>
          {draft.enablePasscode && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <label htmlFor="passcode-value" className="sr-only">4-digit PIN</label>
                <input
                  id="passcode-value"
                  name="passcode"
                  type={draft.showPasscode ? 'text' : 'password'}
                  maxLength={4}
                  value={draft.passcode}
                  onChange={e => updateDraft({ passcode: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                  placeholder="4-digit PIN daalo"
                  className="flex-1 rounded-xl bg-white/5 border border-white/10 px-4 py-2 text-sm text-white tracking-widest font-mono"
                  inputMode="numeric"
                  pattern="\d{4}"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={draft.passcode.length > 0 && draft.passcode.length < 4}
                  aria-describedby={draft.passcode.length > 0 && draft.passcode.length < 4 ? 'passcode-error' : undefined}
                />
                <button
                  type="button"
                  aria-pressed={draft.showPasscode}
                  onClick={() => updateDraft({ showPasscode: !draft.showPasscode })}
                  className="px-3 py-2 rounded-lg bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition text-sm"
                >
                  {draft.showPasscode ? 'Hide' : 'Show'}
                </button>
                {draft.passcode.length === 4 && (
                  <button
                    type="button"
                    onClick={copyPin}
                    className="px-3 py-2 rounded-lg bg-gold/10 text-gold hover:bg-gold/20 transition text-sm font-medium"
                  >
                    Copy PIN
                  </button>
                )}
              </div>
              {!draft.passcodeConsentGiven && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <label className="flex items-center gap-2 text-sm text-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      name="passcode-consent"
                      onChange={e => updateDraft({ passcodeConsentGiven: e.target.checked })}
                      className="h-4 w-4 rounded accent-blood"
                    />
                    Main confirm karta hoon ki receiver ko PIN pata hai (ya main alag se dunga)
                  </label>
                </div>
              )}
              {draft.passcode.length > 0 && draft.passcode.length < 4 && (
                <p id="passcode-error" role="status" aria-live="polite" className="text-xs text-rose-400">PIN exactly 4 digits hona chahiye</p>
              )}
            </div>
          )}
        </div>

        {/* Background Music */}
        <div className="rounded-xl bg-white/5 p-4 border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <label htmlFor="enable-background-music" className="text-sm font-medium text-slate-300">Background Music add karo</label>
            <input
              id="enable-background-music"
              name="enable-background-music"
              type="checkbox"
              checked={draft.enableBgMusic}
              onChange={e => updateDraft({ enableBgMusic: e.target.checked })}
              className="h-4 w-4 rounded accent-blood"
            />
          </div>
          {draft.enableBgMusic && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400 mb-1">Ek licensed romantic instrumental loop choose karo:</p>
              <div className="flex flex-wrap gap-3">
                {AUDIO_TRACKS.map((t) => (
                  <div key={t.id} className="relative group">
                    <button
                      type="button"
                      aria-pressed={draft.selectedTrack === t.id}
                      onClick={() => updateDraft({ selectedTrack: t.id })}
                      className={`flex flex-col items-center gap-1 px-4 py-3 rounded-2xl border transition w-36 ${
                        draft.selectedTrack === t.id
                          ? 'border-gold bg-gold/10 text-gold shadow-lg shadow-gold/10'
                          : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <span className="font-medium text-sm text-center">{t.label}</span>
                      <span className="text-[10px] opacity-70">{t.mood}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => playAudioPreview(t.id)}
                      className={`absolute -top-2 -right-2 p-2 rounded-full shadow-md transition ${
                        audioPreview?.trackId === t.id && audioPreview.playing
                          ? 'bg-gold text-slate-950'
                          : 'bg-slate-800 text-gold hover:bg-gold hover:text-slate-950'
                      }`}
                      aria-label={`Preview ${t.label}`}
                    >
                      {audioPreview?.trackId === t.id && audioPreview.playing ? '⏸' : '▶'}
                    </button>
                  </div>
                ))}
              </div>
              {!draft.selectedTrack && (
                <p className="text-xs text-rose-400">Ek track select karo.</p>
              )}
              {!draft.musicConsentGiven && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <label className="flex items-center gap-2 text-sm text-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      name="music-consent"
                      onChange={e => updateDraft({ musicConsentGiven: e.target.checked })}
                      className="h-4 w-4 rounded accent-blood"
                    />
                    Main confirm karta hoon ki ye music sirf personal gifting ke liye hai
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Progress bar
  const progress = (draft.step / STEPS.length) * 100;

  return (
    <main id="main-content" tabIndex={-1} className="min-h-dvh bg-deep px-6 py-8 text-slate-100 safe-bottom">
      {/* Checkout Drawer */}
      {showCheckout && pendingCardId && (
        <dialog ref={checkoutDialogRef} aria-labelledby="checkout-title" aria-describedby="checkout-summary" className="fixed inset-0 m-0 flex h-full w-full max-h-none max-w-none items-end justify-center overflow-y-auto overscroll-contain border-0 bg-transparent p-4 sm:items-center" onClose={() => { setShowCheckout(false); setPendingCardId(null); }}>
          <section className="max-h-[90dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl">
            <h2 id="checkout-title" className="text-xl font-display text-gold text-balance mb-4">Letter complete karo</h2>
            <div id="checkout-summary" className="space-y-3 p-4 bg-slate-900/50 rounded-lg border border-slate-700 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Letter (5 pages, photos, music)</span>
                <span className="text-white">₹149</span>
              </div>
              <div className="flex justify-between text-sm text-slate-400">
                <span>30 din mein expire hoga</span>
                <span>Auto-renewal nahi</span>
              </div>
              <p className="text-xs text-slate-400">
                7 din mein refund agar letter open nahi hua. {' '}
                <a href="/refunds" className="underline text-gold">Refund Policy</a> dekho.
              </p>
            </div>
            <button
              onClick={() => processPayment(pendingCardId)}
              disabled={saving}
              className="w-full rounded-full bg-blood py-3 font-semibold text-white hover:bg-blood-dark disabled:opacity-50"
            >
              {saving ? 'Process ho raha...' : 'UPI se ₹149 pay karo'}
            </button>
            <button
              onClick={() => { setShowCheckout(false); setPendingCardId(null); onBack(); }}
              className="w-full mt-3 text-slate-400 text-sm"
            >
              Baad mein dekhenge
            </button>
          </section>
        </dialog>
      )}

      {/* Preview Modal */}
      {previewOpen && (
        <dialog ref={previewDialogRef} aria-labelledby="preview-title" className="fixed inset-0 m-0 flex h-full w-full max-h-none max-w-none items-center justify-center overflow-y-auto overscroll-contain border-0 bg-transparent p-4" onClose={() => setPreviewOpen(false)}>
          <section className="max-h-[90dvh] w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h2 id="preview-title" className="font-display text-gold">Letter ka Preview dekho</h2>
              <button type="button" onClick={() => setPreviewOpen(false)} aria-label="Preview band karo" className="rounded-lg bg-white/10 p-2 text-slate-400 hover:bg-white/20 hover:text-white transition">✕</button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              <p className="text-sm text-slate-400 mb-3 text-center">Preview dikhaega ki recipient letter kaise dekhega</p>
              <div className="space-y-4">
                {STEPS.slice(0, 5).map((s) => {
                  const p = draft.pages[s.id as 1|2|3|4|5];
                  return (
                    <div key={s.id} className="rounded-xl bg-white/5 p-4 border border-white/10">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gold font-medium">Page {s.id} — {s.label}</span>
                        {p.photoPreview && <span className="text-xs text-green-400">📷 Photo attached</span>}
                      </div>
                      <p className="text-slate-300 whitespace-pre-wrap">{p.text || <span className="text-slate-500 italic">(empty)</span>}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </dialog>
      )}

      <div className="mx-auto max-w-2xl">
        {/* Header + Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="serif text-2xl text-gold text-balance">Apna Letter Banayein</h1>
            <button type="button" onClick={onBack} className="text-sm text-slate-400 hover:text-white">Cancel</button>
          </div>
          {/* Progress bar */}
          <div role="progressbar" aria-label="Khat banane ka progress" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={draft.step} aria-valuetext={`Step ${draft.step} of ${STEPS.length}: ${STEPS[draft.step - 1].label}`} className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-2">
            <div
              className="h-full bg-gold rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <ol aria-label="Khat banane ke steps" className="flex justify-between text-xs text-slate-500">
            {STEPS.map((s, i) => (
              <li
                key={s.id}
                aria-current={draft.step === s.id ? 'step' : undefined}
                className={`font-medium transition-colors ${
                  draft.step === s.id ? 'text-gold' : draft.step > s.id ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {s.label}
              </li>
            ))}
          </ol>
        </div>

        {/* Auto-save indicator */}
        <div className="mb-4 flex items-center justify-between">
          <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs">
            <span className={`w-2 h-2 rounded-full transition-colors ${
              saveStatus === 'saving' ? 'bg-amber-400 animate-pulse' :
              saveStatus === 'saved' ? 'bg-green-400' :
              'bg-slate-600'
            }`} />
            <span className="text-slate-400">
              {saveStatus === 'saving' ? 'Save ho raha…' : saveStatus === 'saved' ? 'Locally save hua' : 'Taiyaar'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="px-3 py-1.5 text-xs rounded-full bg-white/10 border border-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition"
          >
            Card Preview
          </button>
        </div>

        {/* Step content */}
        <div className="space-y-6">{renderStep()}</div>

        {/* Navigation */}
        <div className="flex gap-4 pt-6 border-t border-white/10">
          {draft.step > 1 && (
            <button
              type="button"
              onClick={prevStep}
              className="flex-1 rounded-full bg-white/10 py-3 font-semibold text-white transition hover:bg-white/20"
            >
              ← Wapas
            </button>
          )}
          {draft.step < 6 ? (
            <button
              type="button"
              onClick={nextStep}
              className="flex-1 rounded-full bg-blood py-3 font-semibold text-white transition hover:bg-blood-dark"
            >
              Aage badho →
            </button>
          ) : (
            <div className="flex gap-4 w-full">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="flex-1 rounded-full bg-white/10 py-3 font-semibold text-white transition hover:bg-white/20"
              >
                Unfinished save karo
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('paid')}
                className="flex-1 rounded-full bg-blood py-3 font-semibold text-white transition hover:bg-blood-dark"
              >
                {saving ? 'Save ho raha…' : 'Save karo & Checkout jao'}
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}