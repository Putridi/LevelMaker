# Releases, updates and code signing

## How a release is made

`.github/workflows/release-studio.yml` builds the installers on GitHub's Windows, Mac and Linux machines:

- **Every push to the working branch** (`terrain-tool-studio-*`) that touches `TerrainToolStudio/desktop`, `TerrainToolStudio/src`
  or the workflow replaces the pre-release **`studio-latest`** on the Releases page.
- **A tag** such as `studio-v1.2.0`, or "Run workflow" with a tag name, makes a separate, permanent release.

Version numbers: branch builds are `major.minor` from `desktop/package.json` plus the workflow's run number
(for example `1.1.57`), so each one is higher than the last. A tag uses the tag's own number (`studio-v1.2.0` gives `1.2.0`).
When you raise `major.minor` in `package.json`, tag with that same `major.minor` so tagged and branch builds stay in order.

## How the installed program updates itself

The program uses `electron-updater` with the "generic" provider pointed at
`https://github.com/Putridi/LevelMaker/releases/download/studio-latest`. Each build uploads `latest.yml` (Windows),
`latest-linux.yml` and `latest-mac.yml` next to the installers; the program reads them to see if there is a newer version.
The repository must stay public for this to work without a token.

- **Windows (setup .exe)** and **Linux (.AppImage)**: 10 seconds after start it checks, downloads a newer version in the
  background, then asks "Restart now / Later". "Later" installs it when the program closes. Turn the check off in
  Preferences ("Check for updates"). Help > Check for updates checks on demand.
- **Mac**: a Mac only installs updates for a signed program, and ours is not signed, so it only says a new version is out
  and opens the release page.
- **Linux .deb**: not updated automatically (install the new .deb).
- **Tagged releases** are not what the program follows; it always follows `studio-latest`.

Tested here (Linux, in the container): a packaged 1.1.5 AppImage pointed at a local copy of a "1.1.6" release found it,
downloaded it, checked its checksum and installed it on quit. Not tested: the Windows installer update, which uses the
same mechanism but cannot be run here.

## Signing the Windows installer

Without signing, Windows SmartScreen shows "Windows protected your PC" and people must click "More info > Run anyway".
Signing removes the "unknown publisher" warning. SmartScreen may still warn for a while until the certificate builds
reputation (since 2024 this is true of EV certificates too).

**Buying a certificate.** Since June 2023, certificate authorities must keep code-signing keys on a hardware token or in a
cloud service, so a new certificate does not come as a `.pfx` file you can upload to GitHub. The practical choices for
signing on GitHub's machines are:

1. **Azure Trusted Signing** (Microsoft; a monthly fee, roughly US$10 a month for the basic plan when this was written).
   Wired into the workflow already. Check Microsoft's page for who is eligible in your country; individual developers
   were not eligible everywhere.
   - In the Azure portal create a *Trusted Signing account*, complete *identity validation*, and create a *certificate
     profile* (Public Trust).
   - Create an *app registration* (Microsoft Entra ID), give it the role *Trusted Signing Certificate Profile Signer*
     on the account, and make a client secret.
   - In GitHub: Settings > Secrets and variables > Actions.
     - **Secrets**: `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`.
     - **Variables**:
       - `AZURE_SIGN_ENDPOINT`: the account's endpoint, e.g. `https://weu.codesigning.azure.net`;
       - `AZURE_SIGN_ACCOUNT`: the account name;
       - `AZURE_SIGN_PROFILE`: the certificate profile name;
       - `AZURE_SIGN_PUBLISHER`: the name on the certificate, exactly.
2. **A cloud-signing certificate from a certificate authority** (for example SSL.com eSigner, DigiCert KeyLocker,
   Certum SimplySign; Certum sells a low-cost certificate for open-source developers). These need a small custom sign
   step in the workflow, which is not written yet.
3. **An older certificate you already have as a `.pfx` file**: base64 it (`base64 -w0 cert.pfx`) into the secret
   `WIN_CSC_LINK` and put its password in `WIN_CSC_KEY_PASSWORD`.

The build log says which one it used ("Signing with Azure Trusted Signing", "Signing with the certificate file" or
"Not signed"). After signing starts, Windows updates check that each new version is signed by the same publisher.
Do not switch certificates with a different publisher name without a release note: older installs would refuse the update.

None of the signing routes has been tried yet (no certificate). The workflow logic was dry-run for each case, and
electron-builder accepted the Azure settings.

## Signing for Mac

This needs an Apple Developer Program membership (yearly fee). Then set `mac.identity`, add notarisation, and add a
`zip` target next to the `dmg` (Mac updates need the zip). After that the Mac version can update itself like Windows.
Not done.
