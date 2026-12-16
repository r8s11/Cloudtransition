import { defineConfig } from 'vite';
import typegpu from 'unplugin-typegpu/vite';
import path from 'node:path';

const atmosphereOut = path.resolve(import.meta.dirname, '../dashboard-app/static');

export default defineConfig(({ mode }) => {
  const lib = mode === 'atmosphere' || process.env.TGPU_ATMOSPHERE === '1';

  if (lib) {
    return {
      plugins: [typegpu({})],
      define: {
        'process.env.NODE_ENV': JSON.stringify('production'),
      },
      build: {
        lib: {
          entry: path.resolve(import.meta.dirname, 'src/atmosphere.ts'),
          formats: ['es'],
          fileName: () => 'tgpu-atmosphere.js',
        },
        outDir: atmosphereOut,
        emptyOutDir: false,
        sourcemap: false,
        target: 'esnext',
      },
    };
  }

  return {
    plugins: [typegpu({})],
  };
});