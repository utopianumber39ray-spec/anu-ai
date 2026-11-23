// Offline replacement for `node --import tsx ...`.
//
// Node 22.6+/24 can strip TypeScript types natively, but extensionless ESM
// specifiers such as `./frostlings.gen` are not resolved to `.ts`. This loader
// adds that one resolution rule. No packages, no downloads, no network.
//
// Usage: node --import ./scripts/ts-resolve-loader.mjs <gate>.mjs

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    const extensionlessRelative =
      specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/i.test(specifier);
    if (error?.code !== 'ERR_MODULE_NOT_FOUND' || !extensionlessRelative) throw error;
    for (const suffix of ['.ts', '.tsx', '.mts', '.cts', '/index.ts']) {
      try {
        return await nextResolve(`${specifier}${suffix}`, context);
      } catch {
        // try the next candidate
      }
    }
    throw error;
  }
}
