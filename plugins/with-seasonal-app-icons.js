const fs = require('fs');
const path = require('path');
const { AndroidConfig, IOSConfig, withAndroidManifest, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

/** iOS alternate icon sets (the default icon is expo.ios.icon). Names are used by DqaAppIconModule.swift. */
const IOS_ALTERNATE_ICONS = [
  { name: 'AppIconRamadan', source: 'assets/images/app-icon/ios-ramadan.png' },
  { name: 'AppIconEid', source: 'assets/images/app-icon/ios-eid.png' },
];

const ICONS = [
  { suffix: 'Default', icon: '@mipmap/ic_launcher', roundIcon: '@mipmap/ic_launcher_round', enabled: true },
  { suffix: 'Ramadan', icon: '@mipmap/ic_launcher_ramadan', roundIcon: '@mipmap/ic_launcher_ramadan_round', enabled: false },
  { suffix: 'Eid', icon: '@mipmap/ic_launcher_eid', roundIcon: '@mipmap/ic_launcher_eid_round', enabled: false },
];

const named = (list, name) => (list ?? []).some((entry) => entry.$?.['android:name'] === name);
const isLauncherFilter = (filter) => named(filter.action, 'android.intent.action.MAIN') && named(filter.category, 'android.intent.category.LAUNCHER');

function withAndroidSeasonalIcons(config) {
  return withAndroidManifest(config, (cfg) => {
    const pkg = cfg.android?.package;
    if (!pkg) throw new Error('with-seasonal-app-icons: expo.android.package is required');
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    const main = AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults);
    const target = main.$['android:name'];

    main['intent-filter'] = (main['intent-filter'] ?? []).filter((filter) => !isLauncherFilter(filter));

    const aliasName = (suffix) => `${pkg}.MainActivity${suffix}`;
    const others = (app['activity-alias'] ?? []).filter((alias) => !ICONS.some(({ suffix }) => alias.$?.['android:name'] === aliasName(suffix)));
    app['activity-alias'] = [
      ...others,
      ...ICONS.map(({ suffix, icon, roundIcon, enabled }) => ({
        $: {
          'android:name': aliasName(suffix),
          'android:targetActivity': target,
          'android:enabled': String(enabled),
          'android:exported': 'true',
          'android:icon': icon,
          'android:roundIcon': roundIcon,
          'android:label': '@string/app_name',
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
            category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }],
          },
        ],
      })),
    ];
    return cfg;
  });
}

/**
 * iOS: one 1024px app icon set per alternate icon in Images.xcassets, listed in
 * ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES so Xcode adds CFBundleAlternateIcons to Info.plist
 * (switched at runtime with setAlternateIconName).
 */
function withIosSeasonalIcons(config) {
  config = withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const { projectRoot } = cfg.modRequest;
      const catalog = path.join(IOSConfig.Paths.getSourceRoot(projectRoot), 'Images.xcassets');
      for (const { name, source } of IOS_ALTERNATE_ICONS) {
        const dir = path.join(catalog, `${name}.appiconset`);
        await fs.promises.rm(dir, { recursive: true, force: true });
        await fs.promises.mkdir(dir, { recursive: true });
        await fs.promises.copyFile(path.join(projectRoot, source), path.join(dir, `${name}.png`));
        const contents = {
          images: [{ filename: `${name}.png`, idiom: 'universal', platform: 'ios', size: '1024x1024' }],
          info: { author: 'expo', version: 1 },
        };
        await fs.promises.writeFile(path.join(dir, 'Contents.json'), `${JSON.stringify(contents, null, 2)}\n`);
      }
      return cfg;
    },
  ]);

  return withXcodeProject(config, (cfg) => {
    const { projectName } = cfg.modRequest;
    const [, target] = IOSConfig.Target.findNativeTargetByName(cfg.modResults, projectName);
    const names = IOS_ALTERNATE_ICONS.map(({ name }) => name).join(' ');
    for (const [, buildConfig] of IOSConfig.XcodeUtils.getBuildConfigurationsForListId(cfg.modResults, target.buildConfigurationList)) {
      if (buildConfig?.buildSettings) buildConfig.buildSettings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = `"${names}"`;
    }
    return cfg;
  });
}

function withSeasonalAppIcons(config) {
  return withIosSeasonalIcons(withAndroidSeasonalIcons(config));
}

module.exports = withSeasonalAppIcons;
