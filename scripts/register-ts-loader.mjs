import { register } from 'node:module';

// Node 24 runs loader hooks in a dedicated thread; `register` is the supported
// way to install them from an --import preload.
register('./ts-resolve-loader.mjs', import.meta.url);
