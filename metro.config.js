/**
 * metro.config.js — gravity-flip
 *
 * Critical for Option 2 (file: local package):
 * Metro's file watcher only covers the project root by default.
 * watchFolders adds ../rn-game-engine so Metro sees engine source changes live.
 * extraNodeModules prevents duplicate React / Skia copies being bundled.
 */
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot  = __dirname;
const engineRoot   = path.resolve(projectRoot, '../rn-game-engine');

const config = getDefaultConfig(projectRoot);

// 1. Watch the engine folder alongside the app
config.watchFolders = [engineRoot];

// 2. Resolve modules from the app first, then the engine.
//    This prevents Metro loading two copies of React, Skia, Reanimated, etc.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(engineRoot,  'node_modules'),
];

// 3. Force single copies of peer dependencies from the app's node_modules
config.resolver.extraNodeModules = {
  'react':                           path.resolve(projectRoot, 'node_modules/react'),
  'react-native':                    path.resolve(projectRoot, 'node_modules/react-native'),
  '@shopify/react-native-skia':      path.resolve(projectRoot, 'node_modules/@shopify/react-native-skia'),
  'react-native-reanimated':         path.resolve(projectRoot, 'node_modules/react-native-reanimated'),
  'react-native-gesture-handler':    path.resolve(projectRoot, 'node_modules/react-native-gesture-handler'),
};

module.exports = config;