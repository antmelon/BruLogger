// Sentry's Metro config: Expo's defaults plus a debug ID in every bundle, which is how uploaded
// source maps are matched to crash reports (see scripts/build-web.sh).
const { createHash } = require('node:crypto');
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

const config = getSentryExpoConfig(__dirname);

// Metro's cache doesn't notice when EXPO_PUBLIC_* values change, and they're compiled into the
// code. So a build reused whichever Supabase project the last build on the machine had: a local
// dev build after `eas update --environment production` talked to production, and an update
// published after dev work would have shipped the dev project to iPhones. Keying the cache on
// the values makes a different project mean a fresh build. (Expo CLI has loaded .env files, or
// eas the EAS environment, into process.env before it reads this file.)
const publicEnv = Object.keys(process.env)
  .filter((key) => key.startsWith('EXPO_PUBLIC_'))
  .sort()
  .map((key) => `${key}=${process.env[key]}`)
  .join('\n');
config.cacheVersion = `${config.cacheVersion ?? ''}:${createHash('sha256').update(publicEnv).digest('hex').slice(0, 16)}`;

module.exports = config;
