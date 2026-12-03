import type { ConfigContext, ExpoConfig } from 'expo/config';

// Static values live in app.json. This file only applies what differs per variant,
// so development, preview and production builds can be installed side by side.
const VARIANTS = {
  development: { name: 'Lexicon (Dev)', id: 'com.rchowell.lexicon.dev', scheme: 'lexicon-dev' },
  preview: {
    name: 'Lexicon (Preview)',
    id: 'com.rchowell.lexicon.preview',
    scheme: 'lexicon-preview',
  },
  production: { name: 'Lexicon', id: 'com.rchowell.lexicon', scheme: 'lexicon' },
} as const;

function getVariant() {
  const name = process.env.APP_VARIANT || 'production';
  if (!Object.hasOwn(VARIANTS, name)) {
    throw new Error(
      `Unknown APP_VARIANT "${name}". Expected: ${Object.keys(VARIANTS).join(', ')}.`
    );
  }
  return VARIANTS[name as keyof typeof VARIANTS];
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = getVariant();
  // Set by `eas init`. EAS Update stays unconfigured until the project is linked.
  const projectId: string | undefined = config.extra?.eas?.projectId;

  return {
    ...config,
    name: variant.name,
    slug: config.slug ?? 'lexicon',
    scheme: variant.scheme,
    ios: { ...config.ios, bundleIdentifier: variant.id },
    android: { ...config.android, package: variant.id },
    ...(projectId && {
      updates: { ...config.updates, url: `https://u.expo.dev/${projectId}` },
    }),
  };
};
