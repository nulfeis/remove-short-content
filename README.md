<img src="extension/icons/128.png" alt="" width="64">

# Remove Short Content

**Take back your attention.** A browser extension that removes Shorts from YouTube on your computer, and lets you turn off other distractions too.

[Leer en español](README.es.md)

**Before**

<img src="docs/youtube-before-en.jpg" alt="YouTube home page with large thumbnails and a row of Shorts">

**After**

<img src="docs/youtube-after-en.jpg" alt="The same page with the extension: no Shorts, and the videos are a list with channel, title and duration">

*Real screenshots of the same YouTube page, signed out. The second one has "Hide Shorts" and "Hide thumbnails" turned on.*

## What it does

Shorts disappear from the home page, search, channels, the side menu and recommendations. If someone sends you a link to a Short, it opens in the regular player: you can watch that one video, without the endless scroll.

Click the extension icon to choose what to hide. Changes apply immediately. The gear has dark mode and the language, English or Spanish.

<img src="docs/popup-light-en.png" alt="Extension popup in light mode: 1 of 5 hidden, with a switch for each YouTube option" width="300"> <img src="docs/popup-dark-en.png" alt="The same popup in dark mode" width="300">

| Option | Default | Effect |
|---|---|---|
| Hide Shorts | On | Hides Shorts and opens their links in the regular player |
| Hide thumbnails | Off | Turns videos into a list with channel, title and duration |
| Hide home feed | Off | Hides the videos on the home page |
| Hide related videos | Off | Hides the recommendations next to a video |
| Hide comments | Off | Hides the comments on a video |

## Install

It works in Brave, Chrome, Edge and other Chromium browsers, version 120 or later. It is not in the Chrome Web Store, so you load it by hand:

1. Download this repository with **Code → Download ZIP** and unzip it, or clone it.
2. Open `brave://extensions`, `chrome://extensions` or `edge://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the `extension` folder.

Keep the folder where it is, because the browser loads the extension from there.

**To update:** replace the files with the new version, or run `git pull`. Then click the reload button on the extension's card and refresh your YouTube tabs.

## Privacy

The extension collects nothing and has no servers. It only has access to `www.youtube.com`, and your settings stay in your browser.

## Limitations

- A Short is whatever YouTube labels as one. Regular videos that happen to be brief still appear.
- YouTube changes its pages often, so something may reappear in a list. If that happens, please [open an issue](https://github.com/nulfeis/remove-short-content/issues).
- It covers the desktop site only, not the mobile site or the apps.

## Roadmap

- Instagram: hide Reels and stories.

## Development

There are no dependencies and no build step. Options are defined in `extension/src/platforms.js`, and the popup is generated from that list.

```bash
npm test          # Unit tests
npm run test:e2e  # Checks live YouTube in a temporary browser profile
```

The live check uses `brave` by default. Set `BROWSER_BIN` to use another Chromium browser, and `HEADED=1` to see the window. It depends on what YouTube serves, so an occasional failure may not be a bug.

## License

[MIT](LICENSE). The popup includes the [Figtree](https://github.com/erikdkennedy/figtree) font, under the [SIL Open Font License](extension/fonts/OFL.txt).
