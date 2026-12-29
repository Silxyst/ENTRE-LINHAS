import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: './',
  build: {
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('/src/story/')) {
            if (/\/act[1-5]\.ts$/.test(norm)) return 'story-act1';
            if (/\/act(6|7|8|9_10)\.ts$/.test(norm)) return 'story-act2';
            if (/\/act(11_13|14_15)\.ts$/.test(norm)) return 'story-act3';
            if (/\/act(16_18|19_20)\.ts$/.test(norm)) return 'story-act4';
            if (/\/act(21_23|24_25)\.ts$/.test(norm)) return 'story-act5';
          }
          if (
            norm.includes('/src/minigames.ts') ||
            norm.includes('/src/auraMinigames.ts') ||
            norm.includes('/src/hotspotCutscenes.ts')
          ) {
            return 'minigames';
          }
          if (
            norm.includes('/src/world2d.ts') ||
            norm.includes('/src/pixelAnimator.ts') ||
            norm.includes('/src/cutscenes.ts') ||
            norm.includes('/src/artProcessor.ts')
          ) {
            return 'world2d';
          }
          if (norm.includes('/src/audio.ts')) return 'audio';
          if (norm.includes('/src/pocketSystems.ts') || norm.includes('/src/phoneWidget.ts')) {
            return 'pocket';
          }
          return undefined;
        },
      },
    },
  },
  esbuild: {
    drop: mode === 'production' ? ['console', 'debugger'] : [],
    legalComments: 'none',
  },
}));
