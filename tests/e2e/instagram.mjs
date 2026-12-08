// Checks the parts of live Instagram that open without an account. Home, Explore
// and messages ask to sign in, so they have to be checked by hand.
// Usage: BROWSER_BIN=chromium npm run test:e2e:instagram (HEADED=1 shows the window)
import { check, count, expectHidden, finish, launch, visible } from './browser.mjs';

const SITE = 'https://www.instagram.com';
const PROFILE = '/natgeo/'; // Public, and it posts both photos and reels.
const REEL = `main a[href*="/reel/"]:has(img)`;
const PHOTO = `main a[href*="/p/"]:has(img)`;
const at = (path) => `location.pathname === '${path}'`;

const browser = await launch();
try {
  const profile = await browser.open(SITE + PROFILE);
  await expectHidden(profile, 'reels in a profile', REEL);
  check('photos in a profile stay', await profile.until(`${visible(PHOTO)} > 0`));
  const id = await profile.run(
    `document.querySelector(${JSON.stringify(REEL)})?.pathname.match(/\\/reel\\/([^/]+)/)[1]`,
  );

  const feed = await browser.open(`${SITE}/reels/`);
  // Without an account the feed may already have picked a reel: then only that one opens.
  check('the Reels feed does not open', await feed.until(`!location.pathname.startsWith('/reels')`));

  const tab = await browser.open(`${SITE}${PROFILE}reels/`);
  check('the Reels tab leads to the profile', await tab.until(at(PROFILE)));

  const single = await browser.open(`${SITE}/reels/${id}/`);
  check('a reel link opens only that reel', await single.until(at(`/reel/${id}/`)));
  check('the single reel is visible', await single.until(`${visible('main video')} === 1`));

  await browser.toggle('instagram.reels');
  check('turning the option off shows reels again', await profile.until(`${visible(REEL)} > 0`));
  const open = await browser.open(`${SITE}/reels/${id}/`);
  check('with the option off the feed opens', await open.until(`${count('video')} > 1`));
  check('and its address is kept', await open.run(`location.pathname.startsWith('/reels/')`));
  await browser.toggle('instagram.reels');
  check('turning it on leaves an open feed', await open.until(`location.pathname.startsWith('/reel/')`));
} finally {
  await browser.close();
  await finish();
}
