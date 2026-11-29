# Bloxd Blueprint

Bloxd Blueprint is a community-made tool for turning Bloxd.io `.bloxdschem` files into a material checklist and a layer-by-layer building guide.

## Web version

The static website is deployed using the GitHub Pages workflow. **One-time setup is required:** open the repository **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**, and save. The workflow token cannot create the Pages site itself, so the first deployment will fail until you enable it here.

Website address: https://lightningblade.github.io/bloxd-io-blueprint-tutorial/

## Windows desktop version

The Electron app wraps the same local website. It checks GitHub Releases for updates when it starts. To publish a Windows installer:

1. Confirm the version in `package.json`.
2. Push your changes to `main`.
3. Create and push a matching version tag, e.g. `git tag v1.0.0` then `git push origin v1.0.0`.
4. The Windows workflow builds an x64 NSIS installer and publishes it to GitHub Releases.

GitHub Actions needs permission to write repository contents/releases. The workflow declares `contents: write`. If a release build is denied, open **Settings → Actions → General → Workflow permissions** and allow read/write permissions.

## Current features

- Import one or more Bloxd `.bloxdschem` files.
- Show non-air block counts and material totals.
- Browse occupied layers with a top-down X/Z map.
- Inspect local X/Y/Z block coordinates and block IDs.
- Export guide data as JSON or print/save the guide as PDF.
- All schematic parsing happens locally in your browser or desktop app.

## Important decoder note

The decoder has been checked against two supplied Bloxd examples: `i_h8_mobfarm1.bloxdschem` (439 non-air blocks, 20 block IDs, 12 occupied layers, stored dimensions 18 × 14 × 20) and `i_h8_mobfarm2.bloxdschem` (523 non-air blocks, 20 block IDs, 13 occupied layers, stored dimensions 19 × 13 × 20). It reads the chunk array using Avro-style values and 32³ RLE chunks. This is a limited sample test, not proof that every Bloxd version or schematic variant is supported. Coordinates preserve the selection offset in the padded chunk grid. Custom block/entity metadata after the chunk array is not decoded yet, so signs, labels, or special block state may not be reproduced in the guide. Unknown block IDs are shown numerically; verify results against the original build.

The block-name lookup is best-effort and uses a public community catalogue when available; otherwise built-in names and numeric IDs are shown.

## Local Windows development

Requires Node.js 22+ and npm:

```bash
npm install
npm start
npm run pack:win
```

The unsigned installer may trigger a Windows SmartScreen unknown-publisher warning. This project is not affiliated with or endorsed by Bloxd.io.
