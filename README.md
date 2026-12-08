<img src="extension/icons/128.png" alt="" width="64">

# Remove Short Content

**Take back your attention.** A browser extension that removes YouTube Shorts and Instagram Reels on your computer, and lets you turn off other distractions too.

[Leer en español](README.es.md)

**YouTube, before**

<img src="docs/youtube-before.jpg" alt="YouTube home page with large thumbnails and a row of Shorts">

**YouTube, after**

<img src="docs/youtube-after.jpg" alt="The same page with the extension: no Shorts, and the videos are a list with channel, title and duration">

*Real screenshots of the same YouTube page, in Spanish and signed out. The second one has "Hide Shorts" and "Hide thumbnails" turned on.*

| Instagram, before | Instagram, after |
|---|---|
| <img src="docs/instagram-before-en.jpg" alt="A public Instagram profile with photos and reels mixed in the grid"> | <img src="docs/instagram-after-en.jpg" alt="The same profile with the extension: only photos and carousels are left"> |

*Real screenshots of the same public profile, signed out. The second one has "Hide Reels" turned on.*

## What it does

Shorts disappear from the home page, search, channels, the side menu and recommendations. If someone sends you a link to a Short, it opens in the regular player: you can watch that one video, without the endless scroll.

On Instagram, Reels disappear from the home page, Explore, profiles and the menu. The Reels feed sends you to the home page, and a link to a reel opens only that one.

Click the extension icon to choose what to hide. Changes apply immediately. The gear has dark mode and the language, English or Spanish.

<img src="docs/popup-youtube-en.png" alt="Extension popup with the YouTube options: 2 of 9 hidden, with a switch for each one" width="300" align="top"> <img src="docs/popup-instagram-en.png" alt="The same popup with the Instagram options" width="300" align="top">

**YouTube**

| Option | Default | Effect |
|---|---|---|
| Hide Shorts | On | Hides Shorts and opens their links in the regular player |
| Hide thumbnails | Off | Turns videos into a list with channel, title and duration |
| Hide home feed | Off | Hides the videos on the home page |
| Hide related videos | Off | Hides the recommendations next to a video |
| Hide comments | Off | Hides the comments on a video |

**Instagram**

| Option | Default | Effect |
|---|---|---|
| Hide Reels | On | Hides Reels and opens their links without the feed |
| Hide stories | Off | Hides the stories bar on the home page |
| Hide home feed | Off | Hides posts and suggested accounts on the home page |
| Hide Explore | Off | Leaves only the search box in Explore |

## Install

It works in Brave, Chrome, Edge and other Chromium browsers, version 120 or later. It is not in the Chrome Web Store, so you load it by hand:

1. Download this repository with **Code → Download ZIP** and unzip it, or clone it.
2. Open `brave://extensions`, `chrome://extensions` or `edge://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the `extension` folder.

Keep the folder where it is, because the browser loads the extension from there.

**To update:** replace the files with the new version, or run `git pull`. Then click the reload button on the extension's card and refresh your YouTube and Instagram tabs.

## Privacy

The extension collects nothing and has no servers. It only has access to `www.youtube.com` and `www.instagram.com`, and your settings stay in your browser.

## Limitations

- A Short is whatever YouTube labels as one. Regular videos that happen to be brief still appear.
- On Instagram, other videos still appear, such as those inside a carousel, and the next arrow of an open post may lead to a reel.
- In narrow windows, Instagram itself does not show the accounts it finds while you type in Explore. Make the window wider to search.
- Both sites change their pages often, so something may reappear in a list. If that happens, please [open an issue](https://github.com/nulfeis/remove-short-content/issues).
- It covers the desktop sites only, not the mobile sites or the apps.

## Development

There are no dependencies and no build step. Options are defined in `extension/src/platforms.js`, and the popup is generated from that list.

```bash
npm test                    # Unit tests
npm run test:e2e            # Checks live YouTube in a temporary browser profile
npm run test:e2e:instagram  # The same for what Instagram shows without an account
```

Instagram's home page and Explore ask you to sign in, so check those by hand. The live checks use `brave` by default. Set `BROWSER_BIN` to use another Chromium browser, and `HEADED=1` to see the window. They depend on what each site serves, so an occasional failure may not be a bug.

## License

[MIT](LICENSE). The popup includes the [Figtree](https://github.com/erikdkennedy/figtree) font, under the [SIL Open Font License](extension/fonts/OFL.txt).
