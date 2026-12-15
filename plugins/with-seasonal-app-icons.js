/**
 * Seasonal launcher icons (Android). Declares one <activity-alias> of MainActivity per icon packaged
 * in the app (modules/dqa-app-icon/android/src/main/res): "Default" (the app icon, enabled) and
 * "Ramadan" / "Eid" (disabled). The launcher entry (MAIN + LAUNCHER) moves from MainActivity to the
 * aliases; MainActivity keeps every other intent filter (deep links), so links and notifications
 * still open it directly. The app enables one alias at a time (modules/dqa-app-icon).
 *
 * iOS is not configured: alternate icons there need a system alert while the app is open.
 */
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
