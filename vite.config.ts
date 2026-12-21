/// <reference types="vitest" />
import path from 'path'
import { defineConfig } from 'vite'
import { loadEnv } from 'vite'

import packageJson from './package.json'

const fileName = {
  es: `bolt.js`,
  iife: `bolt.iife.js`,
}

const formats = Object.keys(fileName) as Array<keyof typeof fileName>

export default defineConfig(({ command, mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '')

  const clientPort = parseInt(env.CLIENT_PORT || '3005', 10)
  const serverPort = parseInt(env.SERVER_PORT || '3001', 10)
  console.log(`Client running on port: ${clientPort}`)

  const isServe = command === 'serve' && !process.env.VITEST
  const familiar = mode === 'familiar'

  return {
    base: './',
    envPrefix: 'BOLT_',
    // When running `vite dev`, serve the example app at examples/index.html
    // Keep library build settings for `vite build`
    ...(isServe
      ? {
          root: path.resolve(__dirname, 'examples'),
        }
      : {}),
    build: {
      outDir: './build/dist',
      emptyOutDir: !familiar,
      lib: {
        entry: path.resolve(
          __dirname,
          familiar ? 'src/familiar.ts' : 'src/index.ts'
        ),
        name: 'BoltSDK',
        formats: familiar ? ['es'] : formats,
        fileName: format => (familiar ? 'familiar.js' : fileName[format]),
      },
    },
    define: {
      __SDK_VERSION__: JSON.stringify(packageJson.version),
      'import.meta.env.BOLT_PUBLISHABLE_KEY': JSON.stringify(
        env.BOLT_PUBLISHABLE_KEY
      ),
    },
    server: {
      open: true, // Automatically open browser
      port: clientPort, // Use CLIENT_PORT from .env.local
      proxy: {
        '/api': {
          target: `http://localhost:${serverPort}`, // Use SERVER_PORT from .env.local
          changeOrigin: true,
        },
      },
    },
    test: {
      watch: false,
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@@': path.resolve(__dirname),
      },
    },
  }
})
