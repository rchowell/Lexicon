import type { ConfigContext } from 'expo/config';

import appConfig from '../app.config';
import appJson from '../app.json';

const resolve = (extra?: Record<string, unknown>) =>
  appConfig({ config: { ...appJson.expo, extra } } as unknown as ConfigContext);

describe('app config', () => {
  const original = process.env.APP_VARIANT;

  afterEach(() => {
    if (original === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = original;
  });

  it.each([
    ['development', 'com.rchowell.lexicon.dev'],
    ['preview', 'com.rchowell.lexicon.preview'],
    ['production', 'com.rchowell.lexicon'],
  ])('uses the %s identifier on both platforms', (variant, id) => {
    process.env.APP_VARIANT = variant;
    const config = resolve();
    expect(config.ios?.bundleIdentifier).toBe(id);
    expect(config.android?.package).toBe(id);
  });

  it('defaults to production', () => {
    delete process.env.APP_VARIANT;
    expect(resolve().name).toBe('Lexicon');
  });

  it('rejects unknown variants', () => {
    process.env.APP_VARIANT = 'staging';
    expect(() => resolve()).toThrow('Unknown APP_VARIANT');
  });

  it('derives the update URL from the EAS project ID', () => {
    expect(resolve().updates?.url).toBeUndefined();
    expect(resolve({ eas: { projectId: 'abc' } }).updates?.url).toBe('https://u.expo.dev/abc');
  });
});
