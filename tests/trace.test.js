import test from "node:test";
import assert from "node:assert/strict";
import { isValidEmail, canAccess, authMessage } from "../src/lib/auth.js";
import { validateNote, noteTime, filterNotes, noteStats, wordCount, noteError } from "../src/lib/notes.js";

const records = [
    { id: "1", title: "React state", content: "Avoid mutating arrays", createdAt: Date.UTC(2026, 10, 20) },
    { id: "2", title: "Firestore", content: "Filter by uid", createdAt: Date.UTC(2026, 11, 6) },
    { id: "3", title: "API", content: "React fetch", createdAt: Date.UTC(2026, 11, 3) }
];

test("email validation accepts addresses from different domains", () => {
    for (const value of ["a@gmail.com", "dev@outlook.com", "A@EXAMPLE.ORG", "  a@sub.example.com ", "first+tag@example.co.uk"])
        assert.equal(isValidEmail(value), true);
});
test("email validation rejects malformed addresses", () => {
    for (const value of ["a@", "@example.com", "a@.com", "a@@example.com", "a b@example.com", "a@-example.com", "a@example-.com", "a@example..com", "", null])
        assert.equal(isValidEmail(value), false);
});
test("workspace requires a verified email account", () => {
    assert.equal(canAccess(null), false);
    assert.equal(canAccess({ email: "a@example.com", emailVerified: false }), false);
    assert.equal(canAccess({ email: "a@gmail.com", emailVerified: true }), true);
    assert.equal(canAccess({ email: "a@outlook.com", emailVerified: true }), true);
    assert.equal(canAccess({ email: null, emailVerified: true }), false);
    assert.equal(canAccess({ email: "a@example.com", emailVerified: "true" }), false);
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
test("timestamp helper accepts Firestore timestamp and numeric timestamp", () => {
    assert.equal(noteTime({ createdAt: { toMillis: () => 123 } }), 123);
    assert.equal(noteTime({ createdAt: 123 }), 123);
    assert.equal(noteTime({ createdAt: null }), 0);
});


test("non-string email and note values do not crash validation", () => {
    assert.equal(isValidEmail(42), false);
    assert.equal(isValidEmail({}), false);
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
