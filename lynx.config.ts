import { pluginQRCode } from '@lynx-js/qrcode-rsbuild-plugin';
import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin';
import { defineConfig } from '@lynx-js/rspeedy';
import { pluginTypeCheck } from '@rsbuild/plugin-type-check';

import { versionDefines } from './scripts/version.mjs';

// `lynx` environment -> .lynx.bundle for Android / iOS (Lynx Explorer or host app).
// `web` environment  -> .web.bundle rendered in browsers by @lynx-js/web-core.
export default defineConfig({
  plugins: [
    pluginQRCode({
      schema(url) {
        // We use `?fullscreen=true` to open the page in LynxExplorer in full screen mode
        return `${url}?fullscreen=true`;
      },
    }),
    pluginReactLynx(),
    pluginTypeCheck(),
  ],
  source: {
    // ADR 0002: release version, build number and short SHA (src/lib/version.ts).
    define: versionDefines(),
  },
  environments: {
    web: {},
    lynx: {},
  },
});
