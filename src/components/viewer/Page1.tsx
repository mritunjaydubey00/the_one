import { useState, useEffect } from 'react';
import type { PageContent } from '../../types';
import { supabase } from '../../lib/supabase';

export default function Page1({ content, animate = false, slug, passcode }: { content: PageContent; animate?: boolean; slug?: string; passcode?: string }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (content.photoKey && slug) {
      supabase.functions.invoke('r2-get-url', {
        body: { r2Key: content.photoKey, slug, passcode: passcode || null },
      }).then(({ data }) => {
        if (data?.signedUrl) setPhotoUrl(data.signedUrl);
      });
    }
  }, [content.photoKey, slug, passcode]);

  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-deep px-6 py-16 text-center">
      <div className="script text-7xl text-gold animate-pulse">{content.text}</div>
      {photoUrl && (
        <img
          src={photoUrl}
          alt="Couple photo"
          className="mt-4 rounded-2xl object-cover max-h-72 w-full max-w-sm border border-white/20 shadow-lg"
        />
      )}
      <p className="max-w-lg font-display text-lg leading-relaxed text-slate-300">
        {content.caption}
      </p>
    </section>
  );
}
