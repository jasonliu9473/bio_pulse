/** @type {import('next').NextConfig} */
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nextConfig = {
  // better-sqlite3 uses native bindings — must be excluded from the
  // webpack bundle and loaded by Node directly at runtime.
  serverExternalPackages: ['better-sqlite3'],

  // Fix Windows OS error 1450 (paged pool exhaustion):
  // Turbopack was watching the entire monorepo because it detected two
  // package-lock.json files. Pinning the root to the dashboard directory
  // prevents it from opening thousands of file handles across the project.
  turbopack: {
    root: __dirname,
  },

  // Webpack fallback: also restrict watched paths when running in
  // webpack mode (e.g. `next build`).
  webpack: (config) => {
    config.watchOptions = {
      ...config.watchOptions,
      ignored: ['**/node_modules/**', '**/.next/**', '**/data/**', '**/logs/**'],
    };
    return config;
  },
};

export default nextConfig;
