// Single source of truth for platforms and options. The popup is built from it.
globalThis.RSC ??= {};

RSC.platforms = [
  {
    id: 'youtube',
    nameKey: 'platformYoutube',
    origin: 'https://www.youtube.com',
    options: [
      { key: 'youtube.shorts', labelKey: 'youtubeShorts', noteKey: 'youtubeShortsNote', default: true },
      { key: 'youtube.thumbnails', labelKey: 'youtubeThumbnails', noteKey: 'youtubeThumbnailsNote', default: false },
      { key: 'youtube.homeFeed', labelKey: 'youtubeHomeFeed', noteKey: 'youtubeHomeFeedNote', default: false },
      { key: 'youtube.related', labelKey: 'youtubeRelated', noteKey: 'youtubeRelatedNote', default: false },
      { key: 'youtube.comments', labelKey: 'youtubeComments', noteKey: 'youtubeCommentsNote', default: false },
    ],
  },
  {
    id: 'instagram',
    nameKey: 'platformInstagram',
    origin: 'https://www.instagram.com',
    options: [
      { key: 'instagram.reels', labelKey: 'instagramReels', noteKey: 'instagramReelsNote', default: true },
      { key: 'instagram.stories', labelKey: 'instagramStories', noteKey: 'instagramStoriesNote', default: false },
      { key: 'instagram.homeFeed', labelKey: 'instagramHomeFeed', noteKey: 'instagramHomeFeedNote', default: false },
      { key: 'instagram.explore', labelKey: 'instagramExplore', noteKey: 'instagramExploreNote', default: false },
    ],
  },
];

RSC.defaults = () =>
  Object.fromEntries(
    RSC.platforms.flatMap(({ options }) => options.map((o) => [o.key, o.default])),
  );

RSC.loadSettings = async (storageArea) => {
  try {
    return await storageArea.get(RSC.defaults());
  } catch {
    return RSC.defaults();
  }
};

// youtube.homeFeed -> <html data-rsc-home-feed="on|off">, which the CSS reads.
RSC.applySettings = (prefix, settings) => {
  for (const [key, enabled] of Object.entries(settings)) {
    if (!key.startsWith(prefix)) continue;
    const name = key.slice(prefix.length);
    const dataKey = `rsc${name[0].toUpperCase()}${name.slice(1)}`;
    document.documentElement.dataset[dataKey] = enabled ? 'on' : 'off';
  }
};
