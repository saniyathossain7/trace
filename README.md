# Trace

A private debugging notebook for recording errors, root causes, fixes and lessons learned. Built for developers with verified academic email accounts under `ac.bd`.

**Live:** [trace-tan-five.vercel.app](https://trace-tan-five.vercel.app/)

## Features

- Email registration, verification, sign-in and password recovery
- Create, read, edit, copy and delete notes
- Search and sort notes by date or title
- Debugging templates, word counts and dashboard statistics
- Private cloud storage, responsive layout and network feedback
- Public read-only sample notebook at `/demo`, accessible without an account

## Stack

React, Vite, Tailwind CSS, React Router, adapted ShadCN/ui components, Firebase Authentication and Cloud Firestore.

## Setup

Use Node.js 22 or 24 LTS.

```bash
npm ci
```

1. Create a Firebase project and register a web app.
2. Enable Email/Password authentication.
3. Create the default Firestore database in production mode and publish `firestore.rules`.
4. Copy `.env.example` to `.env.local` and enter the six Firebase web app configuration values.
5. Add `localhost` and the deployed hostname to Authentication's authorized domains.

```bash
npm run dev
```

Register with an `ac.bd` email or an institutional subdomain such as `student@iiuc.ac.bd`, and verify it before signing in. Keep real environment files out of Git.

## Data and access

The `notes` collection stores `title` (string), `content` (string), `userId` (Firebase UID) and `createdAt` (Firestore timestamp). Firestore rules enforce verified institutional emails, document ownership and field validation. The app checks the email domain before registration, login and workspace access. Firebase's client authentication API itself is not a server-side domain allowlist.

## Frontend preview

```bash
npm run dev:mp5
npm run build:mp5
```

The frontend-only preview uses temporary in-memory notes and a simulated session. Use the preview workspace button or fictional credentials. It does not connect to Firebase, and its state resets on refresh. The normal production build uses the real Firebase adapter instead.

## Testing

```bash
npm test
npm run build
npm run preview
```

Run local database rule tests with Java 21 and Firebase CLI 15.39.0:

```bash
npx firebase-tools@15.39.0 emulators:exec --project demo-trace --only auth,firestore "node scripts/check-rules.mjs"
```

## Deployment

Import the repository into Vercel as a Vite project. Set the variables in `.env.example`, install with `npm ci`, build with `npm run build`, and use `dist` as output. Publish the Firestore rules and authorize the deployed hostname.

To deploy the frontend-only preview to the existing Vercel project, link the local directory to that project and run `npx vercel deploy --build-env TRACE_FRONTEND_PREVIEW=1` without `--prod`. The flag is only accepted in the Preview environment. Leave it unset for normal production deployments.

Firebase Hosting is also supported:

```bash
npm run build
npx firebase-tools login
npx firebase-tools deploy --project YOUR_PROJECT_ID --only firestore:rules,hosting
```
