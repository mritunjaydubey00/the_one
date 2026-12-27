import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

export default function R2Image({ photoKey, slug, passcode, className }: { photoKey?: string; slug?: string; passcode?: string; className?: string }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (photoKey && slug) {
      supabase.functions.invoke('r2-get-url', {
        body: { r2Key: photoKey, slug, passcode: passcode || null },
      }).then(({ data }) => {
        if (data?.signedUrl) setPhotoUrl(data.signedUrl);
      });
    }
  }, [photoKey, slug, passcode]);

  if (!photoUrl) return null;
  return <img src={photoUrl} alt="Couple photo" className={className} />;
}