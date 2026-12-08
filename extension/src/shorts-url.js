globalThis.RSC ??= {};

// Returns the video ID of a Shorts URL, or null if it is not one.
RSC.shortsId = (href) => {
  const origin = 'https://www.youtube.com';
  if (!URL.canParse(href, origin)) return null;
  const url = new URL(href, origin);
  if (url.origin !== origin) return null;
  return url.pathname.match(/^\/shorts\/([\w-]{11})\/?$/)?.[1] ?? null;
};
