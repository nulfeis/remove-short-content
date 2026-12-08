globalThis.RSC ??= {};

// Returns where to go instead of a Reels feed, or null if it is not one.
// /reels/ID/ is the endless feed starting at that reel; /reel/ID/ is only that reel.
RSC.withoutReels = (href) => {
  const { pathname } = new URL(href);
  if (/^\/reels(\/audio\/.*)?\/?$/.test(pathname)) return '/';
  const reel = pathname.match(/^\/reels\/([\w-]+)\/?$/);
  if (reel) return `/reel/${reel[1]}/`;
  const profile = pathname.match(/^\/([\w.]+)\/reels\/?$/);
  return profile && `/${profile[1]}/`;
};
