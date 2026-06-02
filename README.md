# Wedding Audio Page

A romantic QR-code audio page with two delivery modes:

- the existing public GitHub Pages backup at the repo root
- the new private Firebase Hosting version in `public/`

## Files

- `index.html`, `style.css`, `script.js`: current GitHub Pages backup version
- `public/index.html`, `public/style.css`, `public/app.js`: Firebase Hosting version with Google sign-in gating
- `assets/greeting.m4a`: original recording source for private upload
- `assets/greeting.mp3`: browser-friendly private upload source
- `assets/us-placeholder.svg`: public placeholder art
- `assets/qr-code.png`: current QR code asset
- `firebase.json`: Firebase Hosting and Storage config
- `storage.rules`: Firebase Storage allowlist rules
- `cors.json`: bucket CORS for browser blob loading
- `generate_qr.swift`: local macOS script to regenerate a QR code for any final URL

## Firebase Privacy Model

- The page shell is public on Firebase Hosting.
- The actual recording and personalized cover art are private in Firebase Storage.
- Only these Google accounts are allowed to load protected assets:
  - `adilevi121197@gmail.com`
  - `netanelshlomi@gmail.com`

## Important Billing Note

New Firebase Storage buckets require the Blaze plan. Hosting itself can be free, but the protected private-media flow depends on Firebase Storage being available in the Firebase project.

## Replace The Photo

1. Keep the public placeholder if you want the locked screen to stay generic.
2. Upload the real protected cover image to Firebase Storage at one of:
   - `private/images/cover.jpg`
   - `private/images/cover.jpeg`
   - `private/images/cover.png`
   - `private/images/cover.webp`
   - `private/images/cover.svg`
3. The Firebase app will automatically use the protected version after sign-in.

## Upload Private Assets

Use the helper script after the Firebase project exists:

```bash
./scripts/upload-private-assets.sh <firebase-project-id>
```

This uploads:

- `assets/greeting.mp3` -> `private/audio/greeting.mp3`
- `assets/greeting.m4a` -> `private/audio/greeting.m4a`
- `assets/us-placeholder.svg` -> `private/images/cover.svg`

## Deploy Firebase

Once the Firebase project is created and authenticated locally:

```bash
npx firebase-tools use <firebase-project-id>
npx firebase-tools deploy --only hosting,storage
```

## GitHub Backup

The original GitHub Pages version remains in place as a rollback/share backup until the Firebase version is fully verified.

## QR Code

The generated QR code lives at `assets/qr-code.png`.

Regenerate it for any final site URL with:

```bash
swift /Users/adi.levi/Documents/wedding/generate_qr.swift "https://your-final-url/"
```
