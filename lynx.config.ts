import { execFileSync } from 'node:child_process';

import { pluginQRCode } from '@lynx-js/qrcode-rsbuild-plugin';
import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin';
import { defineConfig } from '@lynx-js/rspeedy';
import { pluginTypeCheck } from '@rsbuild/plugin-type-check';

// ADR 0002: release version, build number and short SHA of HEAD, embedded as
// compile-time constants (see src/lib/version.ts).
const v = Object.fromEntries(
  execFileSync('node', ['scripts/version.mjs', 'version'], { encoding: 'utf8' })
    .trim()
    .split('\n')
    .map((line) => line.split('=')),
);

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
    define: {
      __ROOTED_VERSION__: JSON.stringify(v.VERSION),
      __ROOTED_BUILD__: JSON.stringify(v.BUILD),
      __ROOTED_SHA__: JSON.stringify(v.SHA),
    },
  },
  environments: {
    web: {},
    lynx: {},
  },
});
