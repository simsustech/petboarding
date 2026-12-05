// A review-session dev config for the poc: the app's own poc-qlayout, mounted with the agent's
// review API (~/Projects/simsustech-pi/agent/review/vite-plugin.mjs) so the page the reviewer has
// open IS the review origin. Untracked on purpose — a harness for the review loop, not app code;
// remove it when the session is over. The plugin list mirrors poc-qlayout/vite.config.mjs; the review plugin is vitrify's built dist copy (the same ReviewPlugin a vitrify app gets from 'vitrify/plugins').
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import presetWind4 from '@unocss/preset-wind4'
import { QuasarPreset, quasarWind4Options } from 'unocss-preset-quasar'
import { Raster } from 'unocss-preset-quasar/styles'
import { reviewVitePlugin } from '/home/stefan/Projects/vitrify/packages/vitrify/dist/plugins/review/index.js'

export default defineConfig({
  root: 'poc-qlayout',
  server: { port: 16301, host: true, strictPort: true },
  plugins: [
    vue(),
    UnoCSS({
      presets: [
        presetWind4(quasarWind4Options),
        QuasarPreset({
          style: Raster,
          sourceColor: '#4EBDC2',
          plugins: ['Notify', 'Dialog'],
          iconSet: 'mdi-v7',
          rasterFonts: 'asset',
          presetWebFonts: { provider: 'bunny', fonts: {} }
        })
      ]
    }),
    reviewVitePlugin({
      dir: '/home/stefan/Projects/petboarding/.worktrees/raster-v2/.review/poc-qlayout',
      title: 'Raster v2 — poc'
    })
  ]
})
