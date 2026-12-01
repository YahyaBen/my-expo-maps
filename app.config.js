const { resolveBrand } = require('./config/brand');
const assets = require('./config/brand-assets.json');
const { build: buildProfiles } = require('./eas.json');

module.exports = ({ config }) => {
  const { brand, variant, apiUrl, googleMaps, googleAuth, pushTopic } = resolveBrand();
  const updateChannel =
    process.env.LOCAL_ANDROID_RELEASE === '1'
      ? 'production'
      : (buildProfiles[process.env.EAS_BUILD_PROFILE]?.channel ?? variant);
  const headingFont = assets.headingFonts[brand.presentation.headingFont];
  const androidGoogleMapsApiKey = googleMaps.androidApiKey || undefined;
  const iosGoogleMapsApiKey = googleMaps.iosApiKey || undefined;
  const googleIosClientId = googleAuth.iosClientId;
  const alternateIcons = Object.entries(brand.alternateIcons);

  return {
    ...config,
    name: brand.name,
    description: brand.description,
    version: brand.version,
    slug: brand.slug,
    scheme: brand.scheme,
    icon: brand.icon,
    owner: brand.eas?.owner,
    updates: {
      ...config.updates,
      url: brand.eas?.projectId ? `https://u.expo.dev/${brand.eas.projectId}` : undefined,
      requestHeaders: {
        ...config.updates?.requestHeaders,
        'expo-channel-name': updateChannel,
      },
    },
    ios: {
      ...config.ios,
      icon: brand.ios.icon ?? brand.icon,
      bundleIdentifier: brand.ios.bundleIdentifier,
      buildNumber: brand.ios.buildNumber,
    },
    android: {
      ...config.android,
      icon: brand.android.icon ?? brand.icon,
      package: brand.android.package,
      versionCode: brand.android.versionCode,
      adaptiveIcon: brand.android.adaptiveIcon,
      googleServicesFile: brand.android.googleServicesFile,
    },
    extra: {
      ...config.extra,
      googleMaps: {
        android: Boolean(androidGoogleMapsApiKey),
        ios: Boolean(iosGoogleMapsApiKey),
      },
      eas: brand.eas?.projectId ? { projectId: brand.eas.projectId } : undefined,
      brand: {
        id: brand.id,
        name: brand.name,
        variant,
        presentation: brand.presentation,
        pushNotifications: Boolean(brand.android.googleServicesFile),
        pushTopic,
        apiUrl,
        googleAuth,
      },
    },
    plugins: [
      ...(config.plugins ?? []),
      ...(process.env.LOCAL_ANDROID_RELEASE === '1' ? ['./config/with-local-android-release'] : []),
      ...(googleIosClientId
        ? [
            [
              'react-native-nitro-google-signin',
              {
                iosUrlScheme: googleIosClientId.split('.').reverse().join('.'),
              },
            ],
          ]
        : brand.android.googleServicesFile
          ? ['react-native-nitro-google-signin']
          : []),
      ['react-native-maps', { androidGoogleMapsApiKey, iosGoogleMapsApiKey }],
      ['./config/with-google-station-clustering', { enabled: Boolean(iosGoogleMapsApiKey) }],
      ['expo-dev-client', { addGeneratedScheme: variant === 'development' }],
      ['expo-font', { fonts: headingFont.file ? [headingFont.file] : [] }],
      [
        'expo-widgets',
        {
          bundleIdentifier: `${brand.ios.bundleIdentifier}.ExpoWidgetsTarget`,
          groupIdentifier: `group.${brand.ios.bundleIdentifier}`,
          enableAndroid: true,
          widgets: [
            {
              name: 'WelcomeWidget',
              displayName: 'Counter',
              description: 'Count up or down from your home screen.',
              ios: {
                supportedFamilies: ['systemSmall'],
                initialLayout: './src/widgets/counter-widget.ios.tsx',
              },
              android: {
                minWidth: 110,
                targetCellWidth: 2,
                targetCellHeight: 2,
                resizeMode: 'none',
                initialLayout: './src/widgets/counter-widget.android.tsx',
              },
            },
          ],
        },
      ],
      ...(alternateIcons.length
        ? [
            [
              'expo-awesome-app-icon',
              {
                icons: Object.fromEntries(
                  alternateIcons.map(([name, { image, foregroundImage, backgroundColor }]) => [
                    name,
                    {
                      ios: { light: image },
                      android: {
                        image,
                        foregroundImage,
                        backgroundColor: foregroundImage
                          ? (backgroundColor ?? brand.android.adaptiveIcon?.backgroundColor)
                          : undefined,
                      },
                    },
                  ]),
                ),
              },
            ],
          ]
        : []),
      [
        'expo-splash-screen',
        {
          image: brand.splash.image,
          backgroundColor: brand.splash.backgroundColor,
          dark: {
            backgroundColor: brand.splash.darkBackgroundColor,
            image: brand.splash.darkImage,
          },
          imageWidth: 200,
          resizeMode: 'contain',
        },
      ],
    ],
  };
};
