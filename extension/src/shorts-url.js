globalThis.RSC ??= {};

// Returns the regular player URL for a Short, or null if it is not a Short.
RSC.shortsToWatch = (href) => {
  const origin = 'https://www.youtube.com';
  if (!URL.canParse(href, origin)) return null;
  const url = new URL(href, origin);
  const id = url.pathname.match(/^\/shorts\/([\w-]{11})\/?$/)?.[1];
  return url.origin === origin && id ? `${origin}/watch?v=${id}` : null;
};
