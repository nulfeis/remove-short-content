// Runs in the page's own context, where YouTube's router can be reached.
// Unlike loading /watch, its internal navigation is never sent back to Shorts.
document.addEventListener('rsc-open-video', ({ detail: videoId }) => {
  document.querySelector('ytd-app')?.dispatchEvent(
    new CustomEvent('yt-navigate', {
      bubbles: true,
      composed: true,
      detail: {
        endpoint: {
          commandMetadata: {
            webCommandMetadata: {
              url: `/watch?v=${videoId}`,
              webPageType: 'WEB_PAGE_TYPE_WATCH',
              rootVe: 3832,
            },
          },
          watchEndpoint: { videoId },
        },
      },
    }),
  );
});
