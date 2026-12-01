export interface TikTokFeaturedVideo {
  /** Numeric TikTok video ID from https://www.tiktok.com/@khng.ndk/video/<id> */
  id: string;
  /** Optional custom short caption override */
  title?: {
    en: string;
    vi: string;
  };
}

export const TIKTOK_CHANNEL = {
  uniqueId: 'khng.ndk',
  handle: '@khng.ndk',
  url: 'https://www.tiktok.com/@khng.ndk',
  creatorEmbedCite: 'https://www.tiktok.com/@khng.ndk',
  creatorEmbedLink: 'https://www.tiktok.com/@khng.ndk?refer=creator_embed',
} as const;

/**
 * Optional pinned individual TikTok video IDs from @khng.ndk.
 * Leave empty to showcase the official live TikTok Creator Feed (which automatically
 * pulls and updates the latest videos directly from https://www.tiktok.com/@khng.ndk).
 * To pin specific videos into the interactive player tabs as well, add their numeric IDs:
 *   { id: '7490123456789012345' }
 */
export const TIKTOK_PINNED_VIDEOS: readonly TikTokFeaturedVideo[] = [];
