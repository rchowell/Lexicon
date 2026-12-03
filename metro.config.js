const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// expo-sqlite runs on WebAssembly on web. The dictionary's .db file is a default asset type.
config.resolver.assetExts.push('wasm');

// expo-sqlite needs SharedArrayBuffer on web, which requires these headers. This covers the dev
// server; the expo-router plugin in app.json sets them for deployments.
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  return middleware(req, res, next);
};

module.exports = config;
