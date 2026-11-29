# Bloxd Blueprint

Turn Bloxd.io `.bloxdschem` files into a practical building tutorial: material quantities, coloured block previews, a 3D isometric view, and layer-by-layer placement steps.

**Website:** https://lightningblade.github.io/bloxd-io-blueprint-tutorial/  
**Downloads:** https://github.com/LightningBlade/bloxd-io-blueprint-tutorial/releases  
**Source:** https://github.com/LightningBlade/bloxd-io-blueprint-tutorial

Bloxd Blueprint is an independent community project and is not affiliated with Bloxd.io.

## Features

- Import one or more Bloxd `.bloxdschem` files.
- Calculate block totals and material quantities.
- Browse occupied layers and their X/Z placement maps.
- View an isometric 3D preview of the build or the selected layer.
- See a colour legend for identified block materials.
- Inspect block IDs and local X/Y/Z coordinates.
- Export guide data as JSON or print/save a PDF.
- Process schematic files locally in the browser or installed app.

## Download and install

Open [GitHub Releases](https://github.com/LightningBlade/bloxd-io-blueprint-tutorial/releases/latest) and choose the installer for your device.

### Windows

The desktop app is packaged with Electron and distributed as an NSIS installer.

- **Windows 10 and Windows 11, 64-bit Intel/AMD (x64):** supported target.
- **Windows 10 and Windows 11, ARM64:** an ARM64 installer target is configured for the v1.0.2 cloud build; the resulting installer still needs testing on a real ARM64 Windows device.
- Windows 7, 8 and 8.1 are not supported by the current Electron runtime.
- 32-bit Windows is not supported.

The installer checks GitHub Releases for app updates when it starts. Windows may show a SmartScreen warning because the installer is not code-signed; only download releases from this repository.

### Android

An Android APK is built in GitHub Actions using Capacitor and Android's Gradle build tools. The configured compatibility target is **Android 8.0 (Oreo) and newer** on devices with a working Android System WebView. The first APK build must complete successfully before an installable APK is available.

- Download the APK asset from a GitHub Release and allow installation from your browser/file manager when Android asks.
- The APK is currently a sideload build, not a Play Store release.
- Android versions and device models have not all been physically tested. Very old phones, vendor-modified WebViews, and devices without Google/compatible WebView updates may not work.
- If no APK is attached to the latest release yet, the Android build has not finished publishing; check the Actions tab.

### Web app (no installation required)

Use the [Bloxd Blueprint website](https://lightningblade.github.io/bloxd-io-blueprint-tutorial/) in a modern browser. On Android Chrome, use **⋮ → Add to Home screen** to create a home-screen shortcut. The website shortcut is not the same thing as a standalone APK.

## How to build releases

All builds are intended to run on GitHub-hosted Actions runners; a local Windows development environment is not required.

1. Update the version in `package.json`.
2. Push the change to `main`.
3. The Windows workflow builds x64 and ARM64 installers and publishes the release.
4. The version tag triggers the Android workflow, which packages the web app into an APK and uploads it to the same GitHub Release.

The workflows require `contents: write) permission to publish release assets. Check **Settings → Actions → General → Workflow permissions** if GitHub denies release uploads.

## Schematic compatibility and limitations

The decoder has been checked against two supplied Bloxd examples:

| Sample | Non-air blocks | Block IDs | Occupied layers | Stored dimensions |
|---|---:|---:|---:|---|
| Mobfarm 1 | 439 | 20 | 12 | 18 × 14 × 20 |
| Mobfarm 2 | 523 | 20 | 13 | 19 × 13 × 20 |

It reads the chunk array using Avro-style values and 32³ RLE chunks. These two samples are a limited test set, not proof that every Bloxd version or schematic variant is supported. Coordinates preserve the selection offset in the padded chunk grid.

Custom block/entity metadata after the chunk array is not decoded yet. Signs, labels, or special block states may therefore be missing from the guide. Block names and colours are best-effort mappings; unknown IDs may be displayed numerically with a fallback colour. Always compare the generated guide with the original build before placing blocks.

## Privacy

Schematic parsing is performed locally in your browser or installed app. The app does not need to upload your blueprint to this repository to create a guide. Network access may be used to look up community block names and to check desktop app updates.

## Contributing and bug reports

Please open an [issue](https://github.com/LightningBlade/bloxd-io-blueprint-tutorial/issues) with:
- Your operating system and version.
- Whether you use the website, Windows app, or Android APK.
- A description of the problem and steps to reproduce it.
- A small sample schematic if you are comfortable sharing it (remove private builds first).
