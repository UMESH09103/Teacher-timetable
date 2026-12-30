const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Fix for Expo SDK 53 + React Native 0.79 deep imports (e.g. react-native/Libraries/Utilities/HMRClient)
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
