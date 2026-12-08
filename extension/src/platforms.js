// Single source of truth for platforms and options. The popup is built from it.
globalThis.RSC ??= {};

RSC.platforms = [
  {
    id: 'youtube',
    nameKey: 'platformYoutube',
    options: [
      { key: 'youtube.shorts', labelKey: 'youtubeShorts', noteKey: 'youtubeShortsNote', default: true },
      { key: 'youtube.thumbnails', labelKey: 'youtubeThumbnails', noteKey: 'youtubeThumbnailsNote', default: false },
      { key: 'youtube.homeFeed', labelKey: 'youtubeHomeFeed', noteKey: 'youtubeHomeFeedNote', default: false },
      { key: 'youtube.related', labelKey: 'youtubeRelated', noteKey: 'youtubeRelatedNote', default: false },
      { key: 'youtube.comments', labelKey: 'youtubeComments', noteKey: 'youtubeCommentsNote', default: false },
    ],
  },
  // A platform without options is shown as "coming soon".
  { id: 'instagram', nameKey: 'platformInstagram', options: [] },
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
