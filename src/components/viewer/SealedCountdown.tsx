import { useEffect, useState } from 'react';
import { formatCountdown } from '../../lib/dateIst';

export default function SealedCountdown({ unlockAt }: { unlockAt: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const locked = new Date(unlockAt).getTime() > now;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-deep px-6 text-center safe-bottom">
      <h1 className="script text-6xl text-gold text-balance">Sealed Letter</h1>
      <p className="font-display text-lg text-slate-200">
        Ye letter is time khulega
      </p>
      <p className="text-5xl font-mono font-bold text-neon" role="timer" aria-live="polite">
        {locked ? formatCountdown(unlockAt, now) : '00:00:00'}
      </p>
      <p className="text-sm text-slate-400">
        {locked ? `Khulega ${new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', timeStyle: 'short' }).format(new Date(unlockAt))}` : 'Khol rahe hain…'}
      </p>
    </div>
  );
}
