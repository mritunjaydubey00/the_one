import { useState, useRef, useEffect } from 'react';
import { AUDIO_TRACKS } from '../../config/audioTracks';
import { supabase } from '../../lib/supabase';

export default function AudioBar({ slug, passcode, enabled, defaultTrackId }: { slug?: string; passcode?: string; enabled?: boolean; defaultTrackId?: string | null }) {
  const [trackId, setTrackId] = useState<string | null>(defaultTrackId || null);
  const [playing, setPlaying] = useState(false);
  const [primed, setPrimed] = useState(false);

  // Re-sync trackId when the passed-in defaultTrackId changes (card loads async)
  useEffect(() => {
    setTrackId(defaultTrackId || null);
    setPrimed(false);
  }, [defaultTrackId]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Fetch presigned URL for selected track
  useEffect(() => {
    if (!trackId || !slug) return;
    const track = AUDIO_TRACKS.find((t) => t.id === trackId);
    if (!track) return;
    supabase.functions.invoke('r2-get-url', {
      body: { r2Key: track.r2Key, slug, passcode: passcode || null },
    }).then(({ data, error }) => {
      if (error) {
        console.error('AudioBar: r2-get-url failed:', error.message);
        return;
      }
      if (data?.signedUrl) setAudioUrl(data.signedUrl);
      else if (data?.error) console.error('AudioBar: card not accessible:', data.error);
    });
  }, [trackId, slug, passcode]);

  // Auto-play when audio URL loads (after user gesture)
  useEffect(() => {
    if (audioUrl && audioRef.current) {
      audioRef.current.src = audioUrl;
      if (playing) audioRef.current.play().catch(() => {});
    }
  }, [audioUrl]);

  const handlePlay = async () => {
    if (!trackId) return;
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
    } else {
      if (!primed) {
        try {
          await audioRef.current?.play();
          setPrimed(true);
        } catch (e) {
          console.log('Audio play blocked, waiting for user gesture');
        }
      } else {
        audioRef.current?.play().catch(() => {});
      }
      setPlaying(true);
    }
  };

  if (!enabled) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 rounded-full bg-black/60 backdrop-blur px-4 py-2 border border-white/10">
      <select
        name="music-track"
        aria-label="Music choose karo"
        value={trackId || ''}
        onChange={(e) => {
          setTrackId(e.target.value || null);
          setPrimed(false);
          setPlaying(false);
        }}
        className="bg-slate-900 text-sm text-slate-300"
      >
        <option value="">Music choose karo</option>
        {AUDIO_TRACKS.map((t) => (
          <option key={t.id} value={t.id}>{t.label}</option>
        ))}
      </select>
      <button
        onClick={handlePlay}
        className="text-gold hover:text-white transition min-w-[60px] text-center"
        aria-label={playing ? 'Roko' : primed ? 'Chalao' : 'Tap karo play ke liye'}
      >
        {primed ? (playing ? '⏸' : '▶') : '🔊 Tap karo play ke liye'}
      </button>
      <audio ref={audioRef} loop />
    </div>
  );
}
