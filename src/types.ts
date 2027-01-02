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
  title: 'Hamesha Tumhare Liye',
  subtitle: 'Dil se likha ek private khat',
  unlockAt: new Date(Date.now() + 1000 * 60 * 30).toISOString(), // demo: unlocks in 30 min
  expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(), // demo: +30 days
  layoutOrder: 'wish_first',
  pages: [
    {
      text: 'Yeh pal sirf tumhare liye',
      caption: 'Jab dil kahe, tab kholna',
    },
    {
      title: 'Tumhari Khwahish',
      text: 'Tumhari chhoti-badi har khwahish poori ho, aur tum hamesha apne khoobsurat andaaz mein pyaar mehsoos karo.',
    },
    {
      title: 'Hamari Yaadein',
      text: 'Woh sukoon bhari shaamein, saath ki khamoshi aur tumhari hansi — meri sabse pyaari yaadein yahi hain.',
    },
    {
      title: 'Mera Vaada',
      text: 'Bade vaadon se zyada, main har din tumhare saath, imaandari aur pyaar se khada rahunga.',
    },
    {
      title: 'Hamesha Tumhara',
      text: 'Har naye kal mein, tumhe phir se chununga.',
      caption: 'Pyaar ke saath',
    },
  ],
};
