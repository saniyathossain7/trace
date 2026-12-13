export const MAX_TITLE = 120;
export const MAX_CONTENT = 20000;
export const debugTemplate = "Problem\n\nWhat I tried\n\nRoot cause\n\nFix\n\nWhat I learned\n";

export function validateNote(title, content) {
    if (typeof title !== "string" || typeof content !== "string") return "Enter valid text for both fields.";
    if (!title.trim() || !content.trim()) return "Enter both a title and note content.";
    if (title.trim().length > MAX_TITLE) return `Keep the title within ${MAX_TITLE} characters.`;
    if (content.trim().length > MAX_CONTENT) return `Keep the note within ${MAX_CONTENT} characters.`;
    return "";
}

export function noteTime(note) {
    return note.createdAt?.toMillis?.() ?? (typeof note.createdAt === "number" ? note.createdAt : 0);
}

export function formatDate(note) {
    const time = noteTime(note);
    return time ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(time) : "Pending";
}

export function wordCount(content) {
    return content.trim() ? content.trim().split(/\s+/).length : 0;
}

export function filterNotes(notes, search = "", sort = "newest") {
    const term = search.trim().toLowerCase();
    return notes.filter(note => `${note.title}\n${note.content}`.toLowerCase().includes(term)).sort((a, b) => {
        if (sort === "title") return a.title.localeCompare(b.title);
        return sort === "oldest" ? noteTime(a) - noteTime(b) : noteTime(b) - noteTime(a);
    });
}

export function noteStats(notes, now = new Date()) {
    return {
        total: notes.length,
        words: notes.reduce((sum, note) => sum + wordCount(note.content), 0),
        month: notes.filter(note => {
            const time = noteTime(note);
            if (!time) return false;
            const date = new Date(time);
            return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        }).length
    };
}

export function noteError(error) {
    const messages = {
        "permission-denied": "Access denied. Check that your email is verified and the Firestore rules are published.",
        "unavailable": "Firestore is unavailable. Check your connection and retry.",
        "deadline-exceeded": "Firestore did not respond in time. Try refreshing your notes.",
        "not-found": "This note no longer exists. Refresh your notebook.",
        "unauthenticated": "Your session has expired. Sign out and sign in again.",
        "resource-exhausted": "Firestore usage limit reached. Try again later."
    };
    return messages[error?.code] || (error?.code ? "Firestore request failed. Please try again." : error?.message || "Something went wrong. Please try again.");
}
