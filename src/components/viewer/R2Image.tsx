import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

const PLACEHOLDER_ART = [
  { background: '#24152f', glow: '#744660', accent: '#ffd166', label: 'Tumhare liye ek khat', alt: 'Band lifaafe ka illustration, shaam ke aasman ke neeche' },
  { background: '#1e1b35', glow: '#785075', accent: '#f6c978', label: 'Ek khwahish sambhaal kar', alt: 'Dil ki ek khwahish wale khat ka illustration' },
  { background: '#25182d', glow: '#6d526c', accent: '#f4c9a5', label: 'Yaad rakhne ka ek pal', alt: 'Halki taaron ki roshni se ghire khat ka illustration' },
  { background: '#201b32', glow: '#86546a', accent: '#f2ca72', label: 'Dil se kiya ek vaada', alt: 'Dil ke seal ke saath band khat ka illustration' },
  { background: '#28172b', glow: '#76516b', accent: '#f3bb89', label: 'Hamesha pyaar ke saath', alt: 'Chamakte chaand ke neeche yaadgaar khat ka illustration' },
];

const PLACEHOLDERS = PLACEHOLDER_ART.map(({ background, glow, accent, label, alt }) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${background}"/>
          <stop offset="1" stop-color="#100d19"/>
        </linearGradient>
        <radialGradient id="glow">
          <stop stop-color="${glow}" stop-opacity=".8"/>
          <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="400" height="300" rx="24" fill="url(#sky)"/>
      <circle cx="304" cy="72" r="82" fill="url(#glow)"/>
      <circle cx="305" cy="72" r="25" fill="${accent}" opacity=".9"/>
      <path d="M62 68l4 11 11 4-11 4-4 11-4-11-11-4 11-4zM336 147l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="${accent}" opacity=".75"/>
      <rect x="121" y="45" width="158" height="190" rx="10" fill="#fff3dd" stroke="#f4d9aa" stroke-width="2"/>
      <path d="M145 91h110M145 108h84M145 125h98" stroke="#b89b83" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M121 145l79 57 79-57v76a14 14 0 0 1-14 14H135a14 14 0 0 1-14-14z" fill="#f4dfc6"/>
      <path d="M121 145l79 57 79-57" fill="none" stroke="#d3ae91" stroke-width="3"/>
      <circle cx="200" cy="184" r="17" fill="${accent}"/>
      <path d="M200 191c-12-7-10-16-4-16 3 0 4 2 4 4 1-2 2-4 5-4 6 0 7 9-5 16z" fill="#6c344d"/>
      <text x="200" y="278" text-anchor="middle" fill="#fff1d3" font-family="Georgia,serif" font-size="15" letter-spacing=".6">${label}</text>
    </svg>`;
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, alt };
});

export default function R2Image({ photoKey, slug, passcode, className, placeholderVariant = 0 }: {
  photoKey?: string;
  slug?: string;
  passcode?: string;
  className?: string;
  placeholderVariant?: number;
}) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isPlaceholder, setIsPlaceholder] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPhotoUrl(null);

    if (!photoKey || !slug) {
      setHasError(false);
      setIsPlaceholder(true);
      return () => { cancelled = true; };
    }

    setHasError(false);
    setIsPlaceholder(false);
    supabase.functions.invoke('r2-get-url', {
      body: { r2Key: photoKey, slug, passcode: passcode || null },
    }).then(({ data, error }) => {
      if (cancelled) return;
      if (!error && data?.signedUrl) {
        setPhotoUrl(data.signedUrl);
      } else {
        setHasError(true);
      }
    }).catch(() => {
      if (!cancelled) setHasError(true);
    });

    return () => { cancelled = true; };
  }, [photoKey, slug, passcode]);

  const placeholder = PLACEHOLDERS[Math.abs(Math.floor(placeholderVariant)) % PLACEHOLDERS.length];
  const loading = placeholderVariant === 0 ? 'eager' : 'lazy';

  if (isPlaceholder) {
    return <img src={placeholder.src} alt={placeholder.alt} width={400} height={300} loading={loading} decoding="async" className={`${className ?? ''} aspect-[4/3]`} />;
  }
  if (hasError) {
    return (
      <div
        role="img"
        aria-label="Tasveer load nahi ho paayi"
        className={`relative flex aspect-[4/3] items-end justify-center overflow-hidden ${className ?? ''}`}
      >
        <img src={placeholder.src} alt="" aria-hidden="true" width={400} height={300} loading={loading} decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <span className="relative z-10 mb-4 rounded-full bg-deep/80 px-4 py-2 text-sm text-white">
          Tasveer load nahi ho paayi
        </span>
      </div>
    );
  }
  if (!photoUrl) return null;

  return (
    <img
      src={photoUrl}
      alt="Is khat mein share ki gayi personal tasveer"
      width={400}
      height={300}
      loading={loading}
      decoding="async"
      className={className}
      onError={(e) => {
        e.currentTarget.onerror = null;
        setHasError(true);
      }}
    />
  );
}