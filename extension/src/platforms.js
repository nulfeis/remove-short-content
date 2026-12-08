// Single source of truth for platforms and options. The popup is built from it.
globalThis.RSC ??= {};

RSC.platforms = [
  {
    id: 'youtube',
    nameKey: 'platformYoutube',
    options: [
      { key: 'youtube.shorts', labelKey: 'youtubeShorts', default: true },
      { key: 'youtube.thumbnails', labelKey: 'youtubeThumbnails', default: false },
      { key: 'youtube.homeFeed', labelKey: 'youtubeHomeFeed', default: false },
      { key: 'youtube.related', labelKey: 'youtubeRelated', default: false },
      { key: 'youtube.comments', labelKey: 'youtubeComments', default: false },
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
