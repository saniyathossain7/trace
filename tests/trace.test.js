import test from "node:test";
import assert from "node:assert/strict";
import { isValidEmail, isAcBdEmail, canAccess, authMessage } from "../src/lib/auth.js";
import { validateNote, noteTime, filterNotes, noteStats, wordCount, noteError } from "../src/lib/notes.js";
import * as preview from "../src/lib/preview.js";

const records = [
    { id: "1", title: "React state", content: "Avoid mutating arrays", createdAt: Date.UTC(2026, 10, 20) },
    { id: "2", title: "Firestore", content: "Filter by uid", createdAt: Date.UTC(2026, 11, 6) },
    { id: "3", title: "API", content: "React fetch", createdAt: Date.UTC(2026, 11, 3) }
];

test("institutional emails include base domain, subdomains and uppercase", () => {
    for (const value of ["a@ac.bd", "student@iiuc.ac.bd", "A@CSE.IIUC.AC.BD", "  a@iiuc.ac.bd "]) assert.equal(isAcBdEmail(value), true);
});
test("reject external and lookalike domains", () => {
    for (const value of ["a@gmail.com", "a@evilac.bd", "a@ac.bd.evil.com", "a@.ac.bd", "a@@iiuc.ac.bd", "a b@iiuc.ac.bd", "a@-x.ac.bd", "a@x-.ac.bd", "a@x..ac.bd", "", null]) assert.equal(isAcBdEmail(value), false);
});
test("workspace requires a verified institutional account", () => {
    assert.equal(canAccess(null), false);
    assert.equal(canAccess({ email: "a@iiuc.ac.bd", emailVerified: false }), false);
    assert.equal(canAccess({ email: "a@gmail.com", emailVerified: true }), false);
    assert.equal(canAccess({ email: "a@iiuc.ac.bd", emailVerified: true }), true);
    assert.equal(canAccess({ email: "a@ac.bd", emailVerified: "true" }), false);
    assert.equal(canAccess({ email: "a@ac.bd", emailVerified: true }), true);
});
test("note validation rejects blank fields and enforces limits", () => {
    assert.ok(validateNote("  ", "content"));
    assert.ok(validateNote("title", "\n "));
    assert.ok(validateNote("x".repeat(121), "content"));
    assert.ok(validateNote("title", "x".repeat(20001)));
    assert.equal(validateNote("x".repeat(120), "x".repeat(20000)), "");
});
test("search matches title and body case-insensitively", () => {
    assert.deepEqual(filterNotes(records, "REACT").map(note => note.id), ["3", "1"]);
    assert.deepEqual(filterNotes(records, "uid").map(note => note.id), ["2"]);
    assert.equal(filterNotes(records, "missing").length, 0);
});
test("sort leaves original array unchanged", () => {
    assert.deepEqual(filterNotes(records).map(note => note.id), ["2", "3", "1"]);
    assert.deepEqual(filterNotes(records, "", "oldest").map(note => note.id), ["1", "3", "2"]);
    assert.deepEqual(filterNotes(records, "", "title").map(note => note.id), ["3", "2", "1"]);
    assert.deepEqual(records.map(note => note.id), ["1", "2", "3"]);
});
test("stats count notes, words and current month", () => {
    assert.deepEqual(noteStats(records, new Date(2026, 11, 6)), { total: 3, words: 8, month: 2 });
    assert.equal(wordCount(" \n\t "), 0);
    assert.equal(wordCount("one\n two\tthree"), 3);
});
test("timestamp helper accepts Firestore timestamp and preview number", () => {
    assert.equal(noteTime({ createdAt: { toMillis: () => 123 } }), 123);
    assert.equal(noteTime({ createdAt: 123 }), 123);
    assert.equal(noteTime({ createdAt: null }), 0);
});
test("MP5 preview registration does not create a real session", async () => {
    let user;
    const unsubscribe = preview.subscribeAuth(value => { user = value; });
    await preview.register("trace@iiuc.ac.bd", "dummy123");
    assert.equal(user, null);
    await assert.rejects(preview.login("a@gmail.com"));
    unsubscribe();
});
test("MP5 preview CRUD, ownership isolation, and sign-out", async () => {
    let user;
    const unsubscribe = preview.subscribeAuth(value => { user = value; });
    await preview.login("first@iiuc.ac.bd");
    const first = user;
    await preview.saveNote(first, null, "  First note  ", "  Test body  ");
    const [note] = await preview.loadNotes(first);
    assert.equal(note.title, "First note");
    assert.equal(note.userId, first.uid);
    assert.deepEqual(Object.keys(note).sort(), ["content", "createdAt", "id", "title", "userId"]);
    await preview.saveNote(first, note.id, "Updated", "Changed");
    assert.equal((await preview.loadNotes(first))[0].createdAt, note.createdAt);
    assert.equal((await preview.loadNotes(first))[0].title, "Updated");
    await preview.logout();
    assert.equal(user, null);
    await assert.rejects(preview.loadNotes(first));
    await preview.login("second@iiuc.ac.bd");
    assert.deepEqual(await preview.loadNotes(user), []);
    await assert.rejects(preview.removeNote(first, note.id));
    await preview.login(first.email);
    await preview.removeNote(first, note.id);
    assert.deepEqual(await preview.loadNotes(first), []);
    await preview.logout();
    unsubscribe();
});


test("non-string email and note values do not crash validation", () => {
    assert.equal(isAcBdEmail(42), false);
    assert.equal(isAcBdEmail({}), false);
    assert.ok(validateNote(null, "body"));
    assert.ok(validateNote("title", 12));
});
test("auth error messages are actionable and do not expose raw service errors", () => {
    assert.match(authMessage({ code: "auth/network-request-failed" }), /internet connection/);
    assert.match(authMessage({ code: "auth/invalid-credential" }), /incorrect/);
    assert.equal(authMessage({ code: "auth/unknown", message: "internal details" }), "Authentication failed. Please try again.");
});
test("Firestore errors distinguish permission, network and deleted records", () => {
    assert.match(noteError({ code: "permission-denied" }), /Access denied/);
    assert.match(noteError({ code: "unavailable" }), /connection/);
    assert.match(noteError({ code: "not-found" }), /no longer exists/);
    assert.equal(noteError(new Error("Reconnect first.")), "Reconnect first.");
});
test("empty notebook and missing timestamps produce safe statistics", () => {
    assert.deepEqual(noteStats([]), { total: 0, words: 0, month: 0 });
    assert.equal(noteStats([{ title: "Pending", content: "one", createdAt: null }], new Date(1970, 0, 1)).month, 0);
});
test("search trims input and preserves multiline note content", () => {
    const note = { id: "x", title: "Error", content: "Line one\n  Line two", createdAt: 1 };
    assert.equal(filterNotes([note], "  LINE TWO  ")[0], note);
    assert.equal(note.content, "Line one\n  Line two");
});
test("MP5 preview returns created ID and rejects missing or foreign note IDs", async () => {
    let user;
    const stop = preview.subscribeAuth(value => { user = value; });
    await preview.login("audit-owner@ac.bd");
    const first = user;
    const id = await preview.saveNote(first, null, "Debug", "Fix");
    assert.equal((await preview.loadNotes(first))[0].id, id);
    assert.equal(await preview.saveNote(first, id, "Changed", "Fix"), id);
    await assert.rejects(preview.saveNote(first, "missing", "No", "No"));
    await preview.login("audit-other@ac.bd");
    await assert.rejects(preview.saveNote(user, id, "Wrong", "Wrong"));
    await assert.rejects(preview.removeNote(user, id));
    await preview.login(first.email);
    await preview.removeNote(first, id);
    await assert.rejects(preview.removeNote(first, id));
    await preview.logout();
    stop();
});

test("general email syntax and institutional policy are separate", () => {
    assert.equal(isValidEmail("name@gmail.com"), true);
    assert.equal(isAcBdEmail("name@gmail.com"), false);
    assert.equal(isAcBdEmail("name@dept.ac.bd"), true);
});

// Public samples contain no account data and remain separate from the private workspace.
test("public sample notes support search and sorting without changing sample data", async () => {
    const { sampleNotes } = await import("../src/lib/samples.js");
    const ids = sampleNotes.map(note => note.id);
    assert.equal(filterNotes(sampleNotes, "permission")[0].id, "permissions");
    assert.deepEqual(filterNotes(sampleNotes, "not-a-real-example"), []);
    assert.equal(filterNotes(sampleNotes, "", "oldest")[0].id, "routing");
    assert.deepEqual(sampleNotes.map(note => note.id), ids);
    assert.ok(sampleNotes.every(note => !Object.hasOwn(note, "userId")));
});
