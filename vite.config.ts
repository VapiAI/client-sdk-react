import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'fs';
import { dirname, join, resolve } from 'path';

function addJsExtensionsToDts(distDir: string) {
  const walk = (dir: string): string[] => {
    const files: string[] = [];
    for (const entry of readdirSync(dir)) {
      const fullPath = join(dir, entry);
      if (statSync(fullPath).isDirectory()) {
        files.push(...walk(fullPath));
      } else if (entry.endsWith('.d.ts')) {
        files.push(fullPath);
      }
    }
    return files;
  };

  const resolveSpecifier = (fileDir: string, specifier: string): string => {
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
      return specifier;
    }
    if (/\.(?:[cm]?js|json|css)$/.test(specifier)) {
      return specifier;
    }
    const target = resolve(fileDir, specifier);
    if (existsSync(`${target}.d.ts`)) {
      return `${specifier}.js`;
    }
    if (existsSync(join(target, 'index.d.ts'))) {
      return `${specifier.replace(/\/$/, '')}/index.js`;
    }
    return specifier;
  };

  const rewrite = (content: string, fileDir: string): string =>
    content
      .replace(
        /((?:from|import)\s+['"])(\.\.?\/[^'"]+)(['"])/g,
        (_match, prefix: string, specifier: string, suffix: string) =>
          `${prefix}${resolveSpecifier(fileDir, specifier)}${suffix}`
      )
      .replace(
        /(import\(\s*['"])(\.\.?\/[^'"]+)(['"]\s*\))/g,
        (_match, prefix: string, specifier: string, suffix: string) =>
          `${prefix}${resolveSpecifier(fileDir, specifier)}${suffix}`
      );

  for (const file of walk(distDir)) {
    const original = readFileSync(file, 'utf8');
    const updated = rewrite(original, dirname(file));
    if (updated !== original) {
      writeFileSync(file, updated, 'utf8');
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react({
      // Ensure compatibility with React 19
      jsxRuntime: 'automatic',
    }),
    dts({
      insertTypesEntry: true,
      afterBuild() {
        addJsExtensionsToDts(resolve(__dirname, 'dist'));
      },
    }),
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'VapiWidgetWeb',
      formats: ['es', 'cjs'],
      fileName: (format) => `index.${format === 'es' ? 'js' : 'cjs'}`,
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', '@vapi-ai/web'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          'react/jsx-runtime': 'React',
          '@vapi-ai/web': 'Vapi',
        },
      },
    },
  },
});
