import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card } from "./ui/card";
import { debugTemplate, MAX_TITLE, MAX_CONTENT, validateNote, wordCount, noteError } from "../lib/notes";

export default function NoteEditor({ note, onSave, onCancel }) {
    const [title, setTitle] = useState(note?.title || "");
    const [content, setContent] = useState(note?.content || "");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    const submitting = useRef(false);
    const dirty = title !== (note?.title || "") || content !== (note?.content || "");

    useEffect(() => {
        if (!dirty && !saving) return;
        function warn(event) { event.preventDefault(); event.returnValue = ""; }
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty, saving]);

    function cancel() {
        if (!dirty || window.confirm("Discard unsaved changes?")) onCancel();
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (submitting.current) return;
        const problem = validateNote(title, content);
        setError(problem);
        if (problem) return;
        submitting.current = true;
        setSaving(true);
        try { await onSave(note?.id || null, title, content); }
        catch (err) { setError(noteError(err)); }
        finally { submitting.current = false; setSaving(false); }
    }

    return <Card className="editor-panel">
        <div className="panel-top"><span className="eyebrow">{note ? "EDIT NOTE" : "NEW NOTE"}</span><Button variant="ghost" size="sm" onClick={cancel} disabled={saving}>Cancel</Button></div>
        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
            <div><label htmlFor="note-title">Title</label><Input id="note-title" value={title} onChange={event => setTitle(event.target.value)} maxLength={MAX_TITLE} placeholder="e.g. Firestore permission denied" required disabled={saving} /></div>
            <div><div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor="note-content">Content</label>{!note && <Button variant="outline" size="sm" onClick={() => setContent(debugTemplate)} disabled={saving || Boolean(content.trim())}>Use debugging template</Button>}</div>
                <textarea id="note-content" className="field note-textarea" rows={13} value={content} onChange={event => setContent(event.target.value)} maxLength={MAX_CONTENT} placeholder="What happened? What did you learn?" required disabled={saving} />
                <div className="flex flex-wrap justify-between gap-2 text-xs muted mt-2"><span>{wordCount(content)} words</span><span>{content.length.toLocaleString()} / {MAX_CONTENT.toLocaleString()} characters</span></div>
            </div>
            {saving && <p className="muted text-xs" role="status">Waiting for the save to finish. Keep this page open; do not submit again.</p>}
            {error && <p className="message error" role="alert">{error}</p>}
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving ? "Saving…" : note ? "Save changes" : "Save note"}</Button><Button variant="outline" onClick={cancel} disabled={saving}>Cancel</Button></div>
        </form>
    </Card>;
}
