# Trace

A private debugging notebook for recording errors, root causes, fixes and lessons learned.

**Live:** [trace-tan-five.vercel.app](https://trace-tan-five.vercel.app/)

## Features

- Email registration, verification, sign-in and password recovery
- Create, read, edit, copy and delete notes
- Search and sort notes by date or title
- Debugging templates and word counts
- Dashboard with recent notes and writing statistics
- Private cloud storage and responsive layout

## Stack

React, Vite, Tailwind CSS, React Router, Firebase Authentication and Cloud Firestore.

## Setup

Requires Node.js 22 or later.

```bash
npm ci
```

1. Create a Firebase project and register a web app.
2. Enable Email/Password authentication.
3. Create the default Firestore database in production mode and publish `firestore.rules`.
4. Copy `.env.example` to `.env.local` and enter the web app configuration.
5. Add `localhost` to Firebase Authentication's authorized domains if needed.

```bash
npm run dev
```

Register with an email address and follow the verification link before signing in. Keep the real environment file out of Git.

## Data

The `notes` collection stores `title`, `content`, `userId` and `createdAt`. Firestore rules restrict access to verified users and their own documents.

## Testing

```bash
npm test
npm run build
npm run preview
```

To test database rules locally, install the Java runtime required by the Firebase emulator and run:

```bash
npx firebase-tools emulators:exec --project demo-trace --only auth,firestore "node scripts/check-rules.mjs"
```

## Deployment

For Vercel, import the repository as a Vite project and configure the variables in `.env.example`. The build command is `npm run build` and the output directory is `dist`.

For Firebase Hosting:

```bash
npm run build
npx firebase-tools login
npx firebase-tools deploy --project YOUR_PROJECT_ID --only firestore:rules,hosting
```

Add the deployed hostname to Firebase Authentication's authorized domains. Publish the Firestore rules before using the live application.
