import { initializeApp } from "firebase/app";
import { initializeAuth, indexedDBLocalPersistence, inMemoryPersistence, onIdTokenChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, signOut, sendPasswordResetEmail } from "firebase/auth";
import { getFirestore, collection, query, where, getDocsFromServer, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { canAccess, isAcBdEmail } from "./auth.js";
import { validateNote } from "./notes.js";

const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const previewMode = false;
export const configured = Object.values(config).every(value => value && !value.startsWith("your-"));
let auth = null;
let db = null;
let temporaryAuth = null;
if (configured) {
    const app = initializeApp(config);
    auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
    db = getFirestore(app);
    // Registration and resend never publish a session to the private workspace.
    const temporaryApp = initializeApp(config, "verification");
    temporaryAuth = initializeAuth(temporaryApp, { persistence: inMemoryPersistence });
}

function requireConfig() {
    if (!auth || !db) throw new Error("Firebase is not configured. See the README for setup instructions.");
}

function normalizedEmail(email) {
    if (!isAcBdEmail(email)) throw new Error("Use an institutional email under ac.bd.");
    return email.trim().toLowerCase();
}

export function subscribeAuth(onChange, onError) {
    if (!auth) {
        onChange(null);
        return () => {};
    }
    return onIdTokenChanged(auth, user => onChange(canAccess(user) ? user : null), onError);
}

export async function register(email, password) {
    requireConfig();
    const credential = await createUserWithEmailAndPassword(temporaryAuth, normalizedEmail(email), password);
    try {
        await sendEmailVerification(credential.user);
    } catch {
        throw new Error("Account created, but the verification email could not be sent. Use Resend verification on the sign-in page.");
    } finally {
        await signOut(temporaryAuth);
    }
    return "Verification email sent. Open the link in your inbox before signing in.";
}

export async function login(email, password) {
    requireConfig();
    const credential = await signInWithEmailAndPassword(auth, normalizedEmail(email), password);
    if (!canAccess(credential.user)) {
        await signOut(auth);
        throw new Error("Verify your institutional email before signing in. You can resend the verification link below.");
    }
}

export async function resend(email, password) {
    requireConfig();
    const credential = await signInWithEmailAndPassword(temporaryAuth, normalizedEmail(email), password);
    try {
        if (credential.user.emailVerified) return "Your email is already verified. Sign in normally.";
        await sendEmailVerification(credential.user);
        return "A new verification email has been sent.";
    } finally {
        await signOut(temporaryAuth);
    }
}

export async function resetPassword(email) {
    requireConfig();
    await sendPasswordResetEmail(temporaryAuth, normalizedEmail(email));
    return "If an account exists, check your inbox for a password reset link.";
}

export async function logout() {
    requireConfig();
    await signOut(auth);
}

function checkUser(user) {
    requireConfig();
    if (!canAccess(auth.currentUser) || auth.currentUser.uid !== user.uid) throw new Error("Your session is no longer valid. Sign in again.");
}

function checkConnection() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error("You appear to be offline. Reconnect before changing your notes.");
}

export async function loadNotes(user) {
    checkUser(user);
    // Use the server so a cached empty result cannot be mistaken for an empty notebook.
    const snapshot = await getDocsFromServer(query(collection(db, "notes"), where("userId", "==", user.uid)));
    return snapshot.docs.map(item => ({ ...item.data(), id: item.id }));
}

export async function saveNote(user, id, title, content) {
    checkUser(user);
    checkConnection();
    const error = validateNote(title, content);
    if (error) throw new Error(error);
    const data = { title: title.trim(), content: content.trim() };
    if (id) {
        await updateDoc(doc(db, "notes", id), data);
        return id;
    }
    const reference = await addDoc(collection(db, "notes"), { ...data, userId: user.uid, createdAt: serverTimestamp() });
    return reference.id;
}

export async function removeNote(user, id) {
    checkUser(user);
    checkConnection();
    await deleteDoc(doc(db, "notes", id));
}
