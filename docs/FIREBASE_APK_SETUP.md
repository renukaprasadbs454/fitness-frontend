# Firebase setup for the FitNerve APK

FitNerve's current signup and password-recovery OTPs are delivered by the backend over SMTP email. Firebase Cloud Messaging (FCM) is used for mobile push notifications such as coach messages, appointment updates, and workout reminders. FCM does not deliver authentication SMS codes.

## Configure Android push notifications

1. Create or select the Firebase project for FitNerve.
2. Add an Android app with package name `com.fitnerve.app`.
3. Enable Firebase Cloud Messaging and download that app's `google-services.json`.
4. Keep `google-services.json` private to your local build setup. It is ignored by Git.
5. Copy `FRONTEND/.env.example` to `FRONTEND/.env` and fill in the `EXPO_PUBLIC_FIREBASE_*` values from Firebase project settings. Set `FIREBASE_ANDROID_GOOGLE_SERVICES_FILE` to the downloaded JSON path.
6. In the backend Firebase project settings, create a service-account key. Base64 encode the JSON and set `FCM_SERVICE_ACCOUNT_BASE64` in `BACKEND/.env`. Do not put this service-account key or its base64 value in the Expo app or commit it.
7. Rebuild the Android APK after adding the native Firebase configuration. A previously built APK will not contain the new Firebase Android resources.

The app asks for notification consent on its first authenticated mobile use, then asks Android for permission. If allowed, it records the user's privacy consent and registers the FCM device token with the backend. Permission and consent can later be changed under Profile → Privacy & Security.

## SMS authentication OTP

SMS OTP is not configured by the values above. To switch or add SMS authentication, Firebase Phone Authentication must be enabled and connected to the backend's account verification flow. The current email OTP remains active until that integration is implemented and its delivery, abuse controls, and account-linking behavior are validated.
