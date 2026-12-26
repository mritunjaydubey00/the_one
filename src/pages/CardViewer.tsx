import { useState } from 'react';
import SealedCountdown from '../components/viewer/SealedCountdown';
import Page1 from '../components/viewer/Page1';
import Page2 from '../components/viewer/Page2';
import Page3 from '../components/viewer/Page3';
import Page4 from '../components/viewer/Page4';
import Page5 from '../components/viewer/Page5';
import { DUMMY_CARD, type CardContent } from '../types';

const PAGES = { 1: Page1, 2: Page2, 3: Page3, 4: Page4, 5: Page5 };

export default function CardViewer({ onBack }: { onBack: () => void }) {
  const [locked, setLocked] = useState(() => new Date(DUMMY_CARD.unlockAt!).getTime() > Date.now());
  const [theme, setTheme] = useState<'blood' | 'neon' | 'gold'>('blood');

  if (locked) return <SealedCountdown unlockAt={DUMMY_CARD.unlockAt!} />;

  const content: CardContent = DUMMY_CARD;
  const PageComponent = PAGES[1];
  const data = content.pages[0];

  return (
    <div className="relative min-h-dvh bg-deep">
      <div data-theme={theme} className="relative z-10">
        <Page1 content={data} />
      </div>
      <button
        type="button"
        onClick={onBack}
        className="fixed right-4 top-4 z-20 rounded-full bg-white/10 px-3 py-1 text-sm backdrop-blur"
      >
        Back
      </button>
      <PageComponent
        content={{ text: content.title, caption: content.subtitle }}
      />
    </div>
  );
}
