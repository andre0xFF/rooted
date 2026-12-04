import { withLynxConfig } from '@lynx-js/react/testing-library/rstest-config';
import { defineConfig } from '@rstest/core';

export default defineConfig({
  extends: withLynxConfig(),
  // Stand-ins for the constants lynx.config.ts embeds at build time.
  source: {
    define: {
      __ROOTED_VERSION__: JSON.stringify('2026.12.0'),
      __ROOTED_BUILD__: JSON.stringify('347'),
      __ROOTED_SHA__: JSON.stringify('a1b2c3d'),
    },
  },
});
