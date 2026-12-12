# Polaris Guide to Teyvat

A story-first, spoiler-aware fan guide for exploring Genshin Impact's world in a thoughtful order.

## Current foundation

- Responsive star-map visual identity with dark and light themes
- Region destination cards, searchable quest list, quest-type filters, and completion tracking
- Login-first navigation for the current browser test
- Admin Studio for pages, tabs, tiles, images, content blocks, and JSON backup/import
- CMS-managed tiles, navigation tabs, and content blocks rendered by the public pages in the same browser
- Static GitHub Pages deployment; no build command required

## Test login

- Username: `admin`
- Password: `PolarisTest2026!`

This is a temporary demo gate only. The credentials are visible in the public client-side code and are not secure. Do not reuse this password.

## Important test-mode limitations

GitHub Pages only serves static files. The current login is a browser-side demonstration with separate administrator and regular-user demo roles, not real authentication. The regular-user account cannot open Admin Studio; the administrator account can. Admin changes are stored in the browser's local storage, so they appear on the public pages only in that same browser/profile and do not sync to other visitors or devices. Clearing browser data removes the local CMS content unless it has been exported.

Before a public launch, replace the demo login with server-side authentication and connect the CMS to a backend API and PostgreSQL database. Never put production credentials or database secrets in frontend JavaScript.

## Publish with GitHub Pages

1. Open this repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then click **Save**.
5. Wait for GitHub Pages to finish publishing. The site address will be:

   https://nashi-2203.github.io/teyvat-guide/

Every commit to the root of main will update the published site automatically.

## Run locally

Open `index.html` in a browser, or serve this folder with any static web server. Some browser features work more reliably through a local static server.

## Content and accuracy

Quest entries are currently a small functional sample. The complete researched quest route, lore archive, character build database, and Paimon companion still need their content passes. Treat the sample catalogue as a UI/functionality test, not a complete or authoritative story route. Check in-game prerequisites and current official information when following the guide.

## Disclaimer

Polaris Guide to Teyvat is an unofficial, fan-made project and is not affiliated with or endorsed by HoYoverse.


## Site-wide visual editor (development mode)

Administrators can open the homepage visual editor from Admin Studio → Homepage. CMS pages can be opened from Admin Studio → Pages & tabs → Open, or from Tiles → Open. Append `?cmsEditor=1` to a supported page URL to enter the administrator-only visual editing view.

The visual editor supports editing page details, CMS content sections, nested tiles, and content within tile/page containers. The editor preserves its mode when following supported internal tile links. Built-in Lore, Builds, and Paimon pages also expose editable page copy and CMS-managed content sections.

**Current development limitation:** all CMS changes are stored in the current browser's `localStorage`. They are not shared with other accounts, browsers, or visitors. The starter quest catalogue is still bundled with the app, but administrators can override region quest lists, edit existing quest entries, and add new ones through the journey visual editor. This is not production authentication or a shared publishing system; a backend and database are required before public multi-user editing.
