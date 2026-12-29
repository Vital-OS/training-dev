import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const vosFitness = resolve(root, '../../../vos-fitness')
const require = createRequire(resolve(vosFitness, 'vite.config.cjs'))
const baseConfig = require(resolve(vosFitness, 'vite.config.cjs'))

export default async (env) => {
  const base = await baseConfig(env)
  return {
    ...base,
    root: resolve(root, 'v2'),
    base: './',
    publicDir: false,
    plugins: (base.plugins || []).filter((plugin) => plugin.name !== 'vos-changelog'),
    css: { postcss: require(resolve(vosFitness, 'postcss.config.cjs')) },
    build: {
      ...base.build,
      outDir: resolve(root, 'dist-training/v2'),
      emptyOutDir: true,
      rollupOptions: { input: resolve(root, 'v2/index.html') },
    },
  }
}
