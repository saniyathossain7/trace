// Run only against the local Firebase emulators; no production project or credentials.
import assert from "node:assert/strict";
import { initializeApp, deleteApp } from "firebase/app";
import { initializeAuth, inMemoryPersistence, connectAuthEmulator, createUserWithEmailAndPassword, sendEmailVerification, applyActionCode } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator, collection, doc, addDoc, getDocFromServer, getDocsFromServer, query, where, updateDoc, deleteDoc, serverTimestamp, Timestamp } from "firebase/firestore";

const projectId = "demo-trace";
const authOrigin = "http://127.0.0.1:9099";
const runId = Date.now().toString(36);
const apps = [];
let passed = 0;

function client(name) {
    const app = initializeApp({ projectId, apiKey: "demo-key", appId: "1:123:web:demo" }, `${name}-${runId}`);
    apps.push(app);
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    connectAuthEmulator(auth, authOrigin, { disableWarnings: true });
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    return { auth, db };
}

async function account(name, domain, verified) {
    const c = client(name);
    const email = `${name}-${runId}@${domain}`;
    const { user } = await createUserWithEmailAndPassword(c.auth, email, "demo-password-123");
    if (verified) {
        await sendEmailVerification(user);
        const response = await fetch(`${authOrigin}/emulator/v1/projects/${projectId}/oobCodes`);
        assert.ok(response.ok, "Cannot retrieve local verification code");
        const { oobCodes } = await response.json();
        const code = oobCodes.find(item => item.email === email && item.requestType === "VERIFY_EMAIL");
        assert.ok(code, "No verification code received");
        await applyActionCode(c.auth, code.oobCode);
        await user.reload();
        await user.getIdToken(true);
        assert.equal(user.emailVerified, true);
    }
    return { ...c, uid: user.uid };
}

async function check(label, action) {
    await action();
    passed++;
    console.log(`PASS: ${label}`);
}

function denied(action) {
    return assert.rejects(action, error => error.code === "permission-denied");
}

function data(uid) {
    return { title: "Example error", content: "Example fix", userId: uid, createdAt: serverTimestamp() };
}

try {
    const owner = await account("owner", "example.ac.bd", true);
    const other = await account("other", "ac.bd", true);
    const unverified = await account("unverified", "example.ac.bd", false);
    const external = await account("external", "example.com", true);
    const lookalike = await account("lookalike", "ac.bd.example.com", true);
    const guest = client("guest");
    const notes = collection(owner.db, "notes");
    let reference;
    await check("verified owner can create", async () => { reference = await addDoc(notes, data(owner.uid)); });
    await check("verified owner can query and read", async () => {
        const result = await getDocsFromServer(query(notes, where("userId", "==", owner.uid)));
        assert.ok(result.docs.some(item => item.id === reference.id));
        const note = await getDocFromServer(reference);
        assert.equal(note.data().userId, owner.uid);
        assert.ok(note.data().createdAt instanceof Timestamp);
    });
    await check("verified owner can edit", async () => {
        const before = (await getDocFromServer(reference)).data().createdAt;
        await updateDoc(reference, { title: "Updated" });
        const after = (await getDocFromServer(reference)).data();
        assert.equal(after.title, "Updated");
        assert.ok(after.createdAt.isEqual(before));
    });
    await check("unfiltered collection query denied", () => denied(() => getDocsFromServer(notes)));
    await check("cross-account read denied", () => denied(() => getDocFromServer(doc(other.db, "notes", reference.id))));
    await check("cross-account update denied", () => denied(() => updateDoc(doc(other.db, "notes", reference.id), { title: "Tampered" })));
    await check("cross-account delete denied", () => denied(() => deleteDoc(doc(other.db, "notes", reference.id))));
    await check("forged owner on create denied", () => denied(() => addDoc(notes, data(other.uid))));
    await check("ownership change denied", () => denied(() => updateDoc(reference, { userId: other.uid })));
    await check("creation timestamp change denied", () => denied(() => updateDoc(reference, { createdAt: Timestamp.fromMillis(0) })));
    await check("unexpected field denied", () => denied(() => updateDoc(reference, { extra: true })));
    await check("invalid content type denied", () => denied(() => updateDoc(reference, { content: 123 })));
    await check("empty title denied", () => denied(() => updateDoc(reference, { title: "" })));
    await check("oversized title denied", () => denied(() => updateDoc(reference, { title: "x".repeat(121) })));
    await check("missing field denied", () => denied(() => addDoc(notes, { title: "Incomplete", userId: owner.uid, createdAt: serverTimestamp() })));
    await check("unverified account denied", () => denied(() => addDoc(collection(unverified.db, "notes"), data(unverified.uid))));
    await check("verified external domain create denied", () => denied(() => addDoc(collection(external.db, "notes"), data(external.uid))));
    await check("verified external domain query denied", () => denied(() => getDocsFromServer(query(collection(external.db, "notes"), where("userId", "==", external.uid)))));
    await check("verified lookalike domain denied", () => denied(() => addDoc(collection(lookalike.db, "notes"), data(lookalike.uid))));
    await check("verified base-domain user can manage own notes", async () => {
        const own = await addDoc(collection(other.db, "notes"), data(other.uid));
        assert.equal((await getDocFromServer(own)).data().userId, other.uid);
        await updateDoc(own, { title: "Updated base-domain note" });
        assert.equal((await getDocFromServer(own)).data().title, "Updated base-domain note");
        await deleteDoc(own);
    });
    await check("unauthenticated access denied", () => denied(() => getDocFromServer(doc(guest.db, "notes", reference.id))));
    await check("other collections denied", () => denied(() => addDoc(collection(owner.db, "other"), data(owner.uid))));
    await check("verified owner can delete", async () => { await deleteDoc(reference); const result = await getDocsFromServer(query(notes, where("userId", "==", owner.uid))); assert.ok(!result.docs.some(item => item.id === reference.id)); });
    console.log(`${passed} Firestore emulator checks passed.`);
} finally {
    await Promise.allSettled(apps.map(app => deleteApp(app)));
}
