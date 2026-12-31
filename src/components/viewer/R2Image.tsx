import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

const PLACEHOLDER_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect fill='%230a0a0a' width='200' height='200'/%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia,serif' font-size='60' fill='%23ffd166'%3E%F0%9F%92%8C%3C/text%3E%3C/svg%3E";

const ROMANTIC_PLACEHOLDERS = [
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect fill='%231a0a1a' width='400' height='300'/%3E%3Ctext x='50%25' y='45%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia,serif' font-size='48' fill='%23ffd166'%3E%F0%9F%92%96%3C/text%3E%3Ctext x='50%25' y='65%25' dominant-baseline='middle' text-anchor='middle' font-family='Montserrat,sans-serif' font-size='12' fill='%238b6f8b' letter-spacing='0.1em'%3EAwaiting your photo%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect fill='%231a0a1a' width='400' height='300'/%3E%3Ctext x='50%25' y='45%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia,serif' font-size='48' fill='%23ffd166'%3E%F0%9F%8C%9B%3C/text%3E%3Ctext x='50%25' y='65%25' dominant-baseline='middle' text-anchor='middle' font-family='Montserrat,sans-serif' font-size='12' fill='%238b6f8b' letter-spacing='0.1em'%3EAwaiting your photo%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect fill='%231a0a1a' width='400' height='300'/%3E%3Ctext x='50%25' y='45%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia,serif' font-size='48' fill='%23ffd166'%3E%E2%9D%A4%EF%B8%8F%3C/text%3E%3Ctext x='50%25' y='65%25' dominant-baseline='middle' text-anchor='middle' font-family='Montserrat,sans-serif' font-size='12' fill='%238b6f8b' letter-spacing='0.1em'%3EAwaiting your photo%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect fill='%231a0a1a' width='400' height='300'/%3E%3Ctext x='50%25' y='45%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia,serif' font-size='48' fill='%23ffd166'%3E%F0%9F%92%9C%3C/text%3E%3Ctext x='50%25' y='65%25' dominant-baseline='middle' text-anchor='middle' font-family='Montserrat,sans-serif' font-size='12' fill='%238b6f8b' letter-spacing='0.1em'%3EAwaiting your photo%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Crect fill='%231a0a1a' width='400' height='300'/%3E%3Ctext x='50%25' y='45%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia,serif' font-size='48' fill='%23ffd166'%3E%E2%9C%8B%EF%B8%8F%3C/text%3E%3Ctext x='50%25' y='65%25' dominant-baseline='middle' text-anchor='middle' font-family='Montserrat,sans-serif' font-size='12' fill='%238b6f8b' letter-spacing='0.1em'%3EAwaiting your photo%3C/text%3E%3C/svg%3E",
];

export default function R2Image({ photoKey, slug, passcode, className }: { photoKey?: string; slug?: string; passcode?: string; className?: string }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  // Generate consistent placeholder based on photoKey or slug
  useEffect(() => {
    if (!photoKey || !slug) {
      const hash = (photoKey || slug || 'default').split('').reduce((a, b) => a + b.charCodeAt(0), 0);
      setPlaceholderIndex(hash % ROMANTIC_PLACEHOLDERS.length);
      setPhotoUrl(ROMANTIC_PLACEHOLDERS[hash % ROMANTIC_PLACEHOLDERS.length]);
      return;
    }

    setHasError(false);
    setPhotoUrl(null);
    supabase.functions.invoke('r2-get-url', {
      body: { r2Key: photoKey, slug, passcode: passcode || null },
    }).then(({ data }) => {
      if (data?.signedUrl) {
        setPhotoUrl(data.signedUrl);
      } else {
        setHasError(true);
        const hash = photoKey.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
        setPlaceholderIndex(hash % ROMANTIC_PLACEHOLDERS.length);
        setPhotoUrl(ROMANTIC_PLACEHOLDERS[hash % ROMANTIC_PLACEHOLDERS.length]);
      }
    }).catch(() => {
      setHasError(true);
      const hash = photoKey.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
      setPlaceholderIndex(hash % ROMANTIC_PLACEHOLDERS.length);
      setPhotoUrl(ROMANTIC_PLACEHOLDERS[hash % ROMANTIC_PLACEHOLDERS.length]);
    });
  }, [photoKey, slug, passcode]);

  if (!photoUrl) return null;

  return (
    <img
      src={photoUrl}
      alt="Couple photo"
      className={className}
      onError={(e) => {
        if (!hasError) {
          e.currentTarget.onerror = null;
          setHasError(true);
          const hash = (photoKey || slug || 'default').split('').reduce((a, b) => a + b.charCodeAt(0), 0);
          setPhotoUrl(ROMANTIC_PLACEHOLDERS[hash % ROMANTIC_PLACEHOLDERS.length]);
        }
      }}
    />
  );
}