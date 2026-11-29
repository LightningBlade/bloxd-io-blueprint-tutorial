# Bloxd Blueprint

Bloxd Blueprint is a community-made tool for turning Bloxd.io \`.bloxdschem\` files into a material checklist and a layer-by-layer building guide.

## Web version

The static website is deployed using the GitHub Pages workflow. After the first push, open **Settings → Pages** and choose **GitHub Actions** as the source if GitHub has not enabled it automatically.

Website address: https://lightningblade.github.io/bloxd-io-blueprint-tutorial/

## Windows desktop version

The Electron app wraps the same local website. It checks GitHub Releases for updates when it starts. To publish a Windows installer:

1. Confirm the version in \`package.json\`.
2. Push your changes to \`main\`.
3. Create and push a matching version tag, e.g. \`git tag v1.0.0\` then \`git push origin v1.0.0\`.
4. The Windows workflow builds an x64 NSIS installer and publishes it to GitHub Releases.

GitHub Actions needs permission to write repository contents/releases. The workflow declares \`contents: write\`.

## Current features

- Import one or more Bloxd \`.bloxdschem\` files.
- Show non-air block counts and material totals.
- Browse occupied layers with a top-down X/Z map.
- Inspect local X/Y/Z block coordinates and block IDs.
- Export guide data as JSON or print/save the guide as PDF.
- All schematic parsing happens locally in your browser or desktop app.

## Important decoder note

The file reader is an initial implementation of the observed Bloxd schematic layout (Avro-style values and 32³ RLE chunks). Bloxd may change the format or include variants this reader does not support. Please compare the output with known builds; unknown block IDs are shown numerically. Do not treat counts or positions as verified until tested against your own schematics.

The block-name lookup is best-effort and uses a public community catalogue when available; otherwise built-in names and numeric IDs are shown.

## Local Windows development

Requires Node.js 22+ and npm:

\`\`\`bash
npm install
npm start
npm run pack:win
\`\`\`

The unsigned installer may trigger a Windows SmartScreen unknown-publisher warning. This project is not affiliated with or endorsed by Bloxd.io.
