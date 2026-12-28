// Licensed royalty-free instrumental loops for The One.
// Audio files are stored in the private R2 bucket under the 'audio/' prefix.
// Only these curated tracks may be offered — user song uploads are disabled
// per legalCompliance.md §7 (IP & Licensing Register).
//
// Each file: ~300-500 KB, M4A/MP3, royalty-free with commercial SaaS embedding rights.
// Drop the actual audio files into your R2 bucket at keys: audio/<id>.mp3

export type AudioTrack = {
  id: string;
  label: string;
  mood: string;
  r2Key: string;
};

export const AUDIO_TRACKS: AudioTrack[] = [
  { id: 'ronaldoreyz-velvet-sax-romance-soulful-kizomba-instrumental-465297', label: 'Velvet Sax Romance', mood: 'Soulful & smooth', r2Key: 'audio/ronaldoreyz-velvet-sax-romance-soulful-kizomba-instrumental-465297.mp3' },
  { id: 'the_mountain-soft-romance-252474', label: 'Soft Romance', mood: 'Gentle & warm', r2Key: 'audio/the_mountain-soft-romance-252474.mp3' },
  { id: 'alanajordan-a-sweet-romance-245694', label: 'A Sweet Romance', mood: 'Tender & sweet', r2Key: 'audio/alanajordan-a-sweet-romance-245694.mp3' },
  { id: 'atlasaudio-romance-636752', label: 'Romance', mood: 'Classic & romantic', r2Key: 'audio/atlasaudio-romance-636752.mp3' },
  { id: 'susan-lu4esm-cancion-de-amor-eterno-422439', label: 'Cancion de Amor Eterno', mood: 'Eternal love', r2Key: 'audio/susan-lu4esm-cancion-de-amor-eterno-422439.mp3' },
];

export const COMPLETE_STORY_BUNDLE_ADDONS = [
  'base_3page', 'pages_4_5', 'scheduled_unlock', 'bg_music',
  'receiver_reply', 'passcode_lock', 'extend_1yr',
];
