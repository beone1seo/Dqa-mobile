const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const ICONS = [
  { suffix: 'Default', icon: '@mipmap/ic_launcher', roundIcon: '@mipmap/ic_launcher_round', enabled: true },
  { suffix: 'Ramadan', icon: '@mipmap/ic_launcher_ramadan', roundIcon: '@mipmap/ic_launcher_ramadan_round', enabled: false },
  { suffix: 'Eid', icon: '@mipmap/ic_launcher_eid', roundIcon: '@mipmap/ic_launcher_eid_round', enabled: false },
];

const named = (list, name) => (list ?? []).some((entry) => entry.$?.['android:name'] === name);
const isLauncherFilter = (filter) => named(filter.action, 'android.intent.action.MAIN') && named(filter.category, 'android.intent.category.LAUNCHER');

function withSeasonalAppIcons(config) {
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

module.exports = withSeasonalAppIcons;
