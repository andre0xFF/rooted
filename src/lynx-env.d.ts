declare module '@lynx-js/types' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface GlobalProps {
    /**
     * Define your global properties in this interface.
     * These types will be accessible through `lynx.__globalProps`.
     */
  }
}

// Build-time constants injected by lynx.config.ts (ADR 0002).
declare global {
  const __ROOTED_VERSION__: string;
  const __ROOTED_BUILD__: string;
  const __ROOTED_SHA__: string;
}

// This export makes the file a module
export {};
