/**
 * EDIT THIS FILE when creating a new app from the template.
 * Build-time configuration only: native code reads the selected public values.
 * Google client IDs and Maps SDK keys are public app credentials. Never add
 * OAuth client secrets, FCM service-account private keys or signing passwords.
 * Optional environment overrides are documented in .env.example.
 */
function launcherIcon(name, appearance) {
  return {
    image: `./assets/app-icons/${name}-${appearance}.png`,
    foregroundImage: `./assets/app-icons/${name}-${appearance}-foreground.png`,
    backgroundColor: appearance === 'light' ? '#F3F6FC' : '#131A2B',
  };
}

const expoDarkIcon = launcherIcon('expo', 'dark');
const expoLightIcon = launcherIcon('expo', 'light');
const hyrkulSplashImage = './assets/images/hyrkul-h.png';

module.exports = {
  // Default for local commands. APP_VARIANT / EAS build profiles can override it.
  variant: 'development',

  app: {
    // Internal brand ID, home-screen name, Expo project slug and deep-link scheme.
    id: 'template',
    name: 'Maps Carburant FR',
    description: 'Native iOS and Android application template.',
    slug: 'expo-maps-template',
    scheme: 'mapscarburantfr',

    // Store-visible version. Increase for incompatible native changes (OTA policy).
    version: '0.0.9',

    // Default and alternate home-screen icons.
    icon: expoDarkIcon.image,
    // Keep existing native aliases so launcher selections survive a binary update.
    alternateIcons: {
      light: expoLightIcon,
      red: launcherIcon('react', 'light'),
      dark: launcherIcon('react', 'dark'),
      yellow: launcherIcon('javascript', 'light'),
      green: launcherIcon('javascript', 'dark'),
    },
    presentation: {
      palette: 'ux', // 'bleach', 'bloom', 'ux' or 'system'; saved user preferences take precedence.
      launch: 'branded', // 'minimal' or 'branded'.
      headingFont: 'system', // Registered ID in config/brand-assets.json.
      launchArtwork: 'hyrkul', // Registered ID in config/brand-assets.json.
    },
    ios: {
      // Production ID; variant identitySuffix is appended automatically.
      bundleIdentifier: 'com.hyrkul.mapscarburantfr',
      buildNumber: '1', // iOS CFBundleVersion; increase before another store upload.
    },
    android: {
      // Production ID; Firebase JSON must match the final package including suffix.
      package: 'com.hyrkul.mapscarburantfr',
      versionCode: 12, // Android build number; increase before another Play upload.
      adaptiveIcon: {
        foregroundImage: expoDarkIcon.foregroundImage,
        backgroundColor: expoDarkIcon.backgroundColor,
      },
    },
    splash: {
      image: hyrkulSplashImage,
      backgroundColor: '#FFFFFF', // UX Template light background.
      darkImage: hyrkulSplashImage,
      darkBackgroundColor: '#0A0A0A', // UX Template dark background.
    },
    eas: {
      owner: 'hyrkul', // Expo account / organization; optional.
      projectId: '78e612d4-0ae1-44e3-a540-a7bf075b5fd0', // Your EAS UUID; '' for local only.
    },
  },

  // Local and EAS environment variables supply the Maps API and Google settings.
  variants: {
    development: {
      description: 'Developer build with Metro and Maps development services.',
      nameSuffix: '',
      identitySuffix: '.dev',
      apiUrl: '',
      googleServicesFile: './google-services.development.json',
      pushTopic: 'all-testing-maps',
      googleMaps: { androidApiKey: '', iosApiKey: '' },
      googleAuth: { webClientId: '', iosClientId: '' },
    },
    preview: {
      description: 'Internal release preview for Maps.',
      nameSuffix: '',
      identitySuffix: '.preview',
      apiUrl: '',
      googleServicesFile: '',
      pushTopic: '',
      googleMaps: { androidApiKey: '', iosApiKey: '' },
      googleAuth: { webClientId: '', iosClientId: '' },
    },
    production: {
      description: 'Store release with Maps production services.',
      nameSuffix: '',
      identitySuffix: '',
      apiUrl: '',
      googleServicesFile: './google-services.json',
      pushTopic: 'all-testing-maps',
      googleMaps: { androidApiKey: '', iosApiKey: '' },
      googleAuth: { webClientId: '', iosClientId: '' },
    },
  },
};
