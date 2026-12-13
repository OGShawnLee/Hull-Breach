import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    // The pinned Three.js release ships its renderer and core in one ES module.
    chunkSizeWarningLimit: 550,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'three', test: /three\.module\.js$/ }],
        },
      },
    },
  },
})
