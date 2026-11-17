# Firebase Cloud Messaging (FCM) Setup for FitNerve APK

FitNerve uses Firebase Cloud Messaging (FCM) to deliver native Android push notifications to standalone APKs and mobile devices.

---

## 1. Supported Notification Types & Channels

Android 8.0+ requires notifications to be sorted into dedicated notification channels. FitNerve automatically configures the following native channels:

| Notification Channel | Channel ID | Priority & Sound | Triggers & Events |
|---|---|---|---|
| **Sessions & Meeting Updates** | `meetings` | **High Priority** (Sound, Vibration, Lights) | • Upcoming meeting reminders (15-60 min before start)<br>• New session booked by client or coach<br>• Meeting rescheduled / time moved<br>• Meeting cancelled |
| **Workout Reminders** | `workouts` | **High Priority** (Sound, Vibration, Lights) | • Daily streak / inactivity nudges<br>• Specific scheduled workout reminders<br>• Coach assigned a new workout plan |
| **Coach Messages** | `messages` | **High Priority** (Sound, Vibration) | • Direct messages sent by coach in chat |
| **Announcements & Alerts** | `announcements` | **Default Priority** (Sound) | • Platform announcements broadcast by admins<br>• Custom notifications sent from Admin Panel |
| **General Updates** | `default` | **Default Priority** | • Fallback channel for account and system alerts |

---

## 2. Frontend APK Configuration

### Step A: Download `google-services.json`
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select or create your FitNerve Firebase project.
3. Add an Android app with package name: **`com.fitnerve.app`**.
4. Download the generated `google-services.json` file.
5. Place the file at: `FRONTEND/google-services.json`. (See `FRONTEND/google-services.json.example` for reference).
   * Note: `google-services.json` is ignored by Git to keep credentials private.

### Step B: Build Settings in `FRONTEND/.env`
Fill in the public Firebase client values in `FRONTEND/.env`:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSy...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=fitnerve.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=fitnerve
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=fitnerve.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:android:...
FIREBASE_ANDROID_GOOGLE_SERVICES_FILE=./google-services.json
```

### Step C: Build the APK
Run the local build script:
```cmd
cd FRONTEND
build-apk.bat
```
Or with EAS CLI:
```bash
eas build --platform android --profile preview
```

---

## 3. Backend Firebase Admin Configuration

The backend dispatches FCM pushes using the `firebase-admin` Node.js SDK and BullMQ background queues.

### Step A: Generate Service Account Key
1. In Firebase Console, go to **Project Settings** ➔ **Service accounts**.
2. Click **Generate new private key** and download the JSON file (e.g. `serviceAccountKey.json`).

### Step B: Encode to Base64
Encode the JSON file to a single-line Base64 string:

**On Windows (PowerShell):**
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("path\to\serviceAccountKey.json"))
```

**On Linux/macOS:**
```bash
base64 -w 0 serviceAccountKey.json
```

### Step C: Configure `BACKEND/.env`
Add the Base64 string to `BACKEND/.env`:
```env
FCM_SERVICE_ACCOUNT_BASE64=eyJ0eXBlIjoic2VydmljZV9hY2NvdW50IiwicHJvamVjdF9pZCI6...
```
Restart the backend (or Docker container) after saving.

---

## 4. Sending Custom Push Notifications from the Admin Panel

1. Open the Admin Portal at `http://localhost:5050/admin` (or deployed URL).
2. Click **Push Notifications** in the navigation sidebar.
3. Select your audience target:
   - **All Active**: Dispatches to all registered devices across clients and coaches.
   - **Clients Only**: Dispatches only to clients.
   - **Coaches Only**: Dispatches only to coaches.
   - **Specific Account**: Deliver directly to a single client/coach by entering their Email or User UUID.
4. Select category (e.g. `APPOINTMENT_REMINDER`, `WORKOUT_REMINDER`, `ANNOUNCEMENT`).
5. Type your Title and Body (or click one of the quick preset buttons).
6. Check the **Android APK Live Preview** on the right side of the screen.
7. Click **Dispatch Push Notification**. The message is immediately queued in BullMQ and pushed to devices via Firebase FCM!

---

## 5. Notification Taps and Deep Linking

When a user taps a notification on their device:
- **Meeting / Session Reminders** ➔ Automatically opens the **Appointments** tab.
- **Workout Reminders & Assignments** ➔ Automatically opens the **Workouts** tab.
- **Coach Messages** ➔ Automatically opens the **Chat** tab.
- **Announcements & Alerts** ➔ Automatically opens the **Notifications** screen.
