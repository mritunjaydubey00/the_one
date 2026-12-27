export type PageContent = {
  title?: string;
  text: string;
  caption?: string;
  photoKey?: string;
};

export type CardContent = {
  title: string;
  subtitle: string;
  pages: PageContent[];
  unlockAt?: string; // ISO UTC
  expiresAt?: string; // ISO UTC
  layoutOrder: 'wish_first' | 'memories_first';
};

// Static dummy data for Phase 1 (plan: "static 5-page card viewer with dummy data")
export const DUMMY_CARD: CardContent = {
  title: 'For You, Always',
  subtitle: 'A private letter made with all my heart',
  unlockAt: new Date(Date.now() + 1000 * 60 * 30).toISOString(), // demo: unlocks in 30 min
  expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(), // demo: +30 days
  layoutOrder: 'wish_first',
  pages: [
    {
      text: 'This moment is for you',
      caption: 'Open when you’re ready',
    },
    {
      title: 'The Wish',
      text: 'Every little thing you wish for, I hope it finds you exactly as you are — beautiful, and loved.',
    },
    {
      title: 'The Memory',
      text: 'Think of the quiet afternoons, the shared silences, the way you laugh. That is us, and it is enough.',
    },
    {
      title: 'The Promise',
      text: 'No grand gestures. Just presence, honesty, and a heart that keeps choosing you.',
    },
    {
      text: 'Forever yours',
      caption: 'Yours always',
    },
  ],
};
