# Wedding Audio Page

A tiny GitHub Pages site for a QR-code greeting card with a custom audio player.

## Files

- `index.html`: page structure
- `style.css`: layout, colors, vinyl styling, animation
- `script.js`: play/pause, timeline, time labels
- `assets/greeting.m4a`: original recording
- `assets/greeting.mp3`: browser-friendly fallback
- `assets/us-placeholder.svg`: temporary center image

## Replace The Photo

1. Add your real photo to `assets/`, for example `assets/us.jpg`
2. In `index.html`, replace:

```html
src="assets/us-placeholder.svg"
```

with:

```html
src="assets/us.jpg"
```

## Publish

1. Create a GitHub repo under `adilevi12`
2. Push this folder
3. Enable GitHub Pages from the main branch
4. Use the final Pages URL for the QR code

Expected URL format:

`https://adilevi12.github.io/<repo-name>/`

## QR Code

Once the final Pages URL exists, generate a QR code that points to the page URL, not the raw audio file and not the GitHub repo page.
