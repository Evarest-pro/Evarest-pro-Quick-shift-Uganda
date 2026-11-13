# QuickShift Uganda — Flutter Android app

This folder contains the separate Flutter implementation of QuickShift Uganda. The existing Lovable/React application remains untouched.

## Current status

The first milestone is a mobile-first Flutter UI foundation with:
- Browseable sample shift listings for Mbarara.
- Search by job, business, category or location.
- Day, evening and night shift filters.
- Shift detail view with skills, date, time and UGX pay.
- Demo apply action and an applications screen.
- Profile placeholder and bottom navigation.
- Calm off-white, slate and teal styling.

**Important:** This is an early UI prototype. Applications are stored only in memory and reset when the app restarts. Authentication, persistent database storage, live API integration, device permissions and employer workflows are not connected yet.

## Requirements

Install Flutter and Android Studio, then check the Android toolchain:

```sh
flutter doctor
```

## Generate the Android platform folder

From this directory, run:

```sh
flutter create --platforms=android .
```

This generates the Android project wrapper while preserving the Dart source and package configuration in this folder.

## Run the app

```sh
flutter pub get
flutter devices
flutter run
```

## Run the smoke test

```sh
flutter test
```

## Planned coursework milestones

1. Authentication: registration, login, validation, remember-me and logout.
2. Navigation and state: worker and employer flows with proper back navigation.
3. Persistent storage: users, profiles, jobs and applications with CRUD.
4. REST API: GET job data, JSON parsing, loading/error/offline handling.
5. Device capability: notifications or location with runtime permission handling.
6. Security, test cases, signed APK and demonstration.

The app should be integrated with a backend only after the screens and user flows are agreed. Never commit service-role keys or other secrets.
