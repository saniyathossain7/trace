// MP5 only: in-memory UI demonstration. No real authentication or cloud writes.
import { isAcBdEmail } from "./auth.js";
import { validateNote } from "./notes.js";

export const previewMode = true;
export const configured = true;
let currentUser = null;
let listeners = [];
const notesByUser = new Map();

function changeUser(user) {
    currentUser = user;
    listeners.forEach(listener => listener(user));
}

export function subscribeAuth(onChange) {
    listeners.push(onChange);
    onChange(currentUser);
    return () => { listeners = listeners.filter(listener => listener !== onChange); };
}

export async function register(email) {
    if (!isAcBdEmail(email)) throw new Error("Use an institutional ac.bd email address.");
    return "Frontend preview: registration form validated. No account or verification email was created. Use sign in to preview the workspace.";
}

export async function login(email) {
    if (!isAcBdEmail(email)) throw new Error("Use an institutional ac.bd email address.");
    const clean = email.trim().toLowerCase();
    changeUser({ uid: clean, email: clean, emailVerified: true });
}

export async function resend() {
    return "Frontend preview: no email was sent.";
}

export async function resetPassword() { return "Frontend preview: no reset email was sent."; }

export async function logout() { changeUser(null); }

function userNotes(user) {
    if (currentUser?.uid !== user.uid) throw new Error("Open the preview workspace first.");
    return notesByUser.get(user.uid) || [];
}

export async function loadNotes(user) { return [...userNotes(user)]; }

export async function saveNote(user, id, title, content) {
    const notes = userNotes(user);
    const error = validateNote(title, content);
    if (error) throw new Error(error);
    const data = { title: title.trim(), content: content.trim() };
    if (id && !notes.some(note => note.id === id)) throw new Error("Note not found.");
    const noteId = id || crypto.randomUUID();
    notesByUser.set(user.uid, id
        ? notes.map(note => note.id === id ? { ...note, ...data } : note)
        : [...notes, { ...data, id: noteId, userId: user.uid, createdAt: Date.now() }]);
    return noteId;
}

export async function removeNote(user, id) {
    const notes = userNotes(user);
    if (!notes.some(note => note.id === id)) throw new Error("Note not found.");
    notesByUser.set(user.uid, notes.filter(note => note.id !== id));
}
