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
  { id: 'soft-piano', label: 'Soft Piano', mood: 'Warm & tender', r2Key: 'audio/soft-piano.mp3' },
  { id: 'gentle-strings', label: 'Gentle Strings', mood: 'Romantic & slow', r2Key: 'audio/gentle-strings.mp3' },
  { id: 'acoustic-guitar', label: 'Acoustic Guitar', mood: 'Cozy & intimate', r2Key: 'audio/acoustic-guitar.mp3' },
  { id: 'music-box', label: 'Music Box', mood: 'Dreamy & nostalgic', r2Key: 'audio/music-box.mp3' },
  { id: 'ambient-pad', label: 'Ambient Pad', mood: 'Calm & airy', r2Key: 'audio/ambient-pad.mp3' },
];

export const COMPLETE_STORY_BUNDLE_ADDONS = [
  'base_3page', 'pages_4_5', 'scheduled_unlock', 'bg_music',
  'receiver_reply', 'passcode_lock', 'extend_1yr',
];
