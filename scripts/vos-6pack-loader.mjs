// Node-Loader für Tests: löst `@vos-6pack/…` über dieselbe Leiter wie Vite auf.
// Einbinden mit: node --import ./scripts/vos-6pack-loader.mjs --test …
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolveSixpack } from './resolve-sixpack.mjs';

const root = pathToFileURL(`${resolveSixpack()}/`).href;
register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier.startsWith('@vos-6pack/')) return next(new URL(specifier.slice(11), ${JSON.stringify(root)}).href, context);
  return next(specifier, context);
}`)}`);
