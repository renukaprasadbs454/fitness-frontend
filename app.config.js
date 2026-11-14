const base = require("./app.json").expo;

const firebase = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || ""
};

module.exports = ({ config }) => {
  const appConfig = { ...base, ...config, extra: { ...base.extra, ...config.extra, firebase } };
  const googleServicesFile = process.env.FIREBASE_ANDROID_GOOGLE_SERVICES_FILE;
  if (googleServicesFile) {
    appConfig.android = { ...appConfig.android, googleServicesFile };
  }
  return appConfig;
};
