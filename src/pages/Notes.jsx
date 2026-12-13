import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import NoteEditor from "../components/NoteEditor";
import NoteItem from "../components/NoteItem";
import { filterNotes, formatDate, wordCount, noteError } from "../lib/notes";

export default function Notes({ notes, loading, error, onReload, onSave, onRemove }) {
    const [params, setParams] = useSearchParams();
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("newest");
    const [editing, setEditing] = useState(null);
    const [confirm, setConfirm] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [notice, setNotice] = useState("");
    const [actionError, setActionError] = useState("");
    const visible = filterNotes(notes, search, sort);
    const creating = params.get("new") === "1";
    const selectedId = params.get("note");
    const selected = visible.find(note => note.id === selectedId) || visible[0];
    const editorOpen = creating || (editing === selected?.id && Boolean(selected));

    function selectNote(id) {
        setEditing(null); setConfirm(false); setActionError(""); setNotice("");
        setParams({ note: id });
    }

    function createNote() {
        setEditing(null); setConfirm(false); setActionError(""); setNotice("");
        setParams({ new: "1" });
    }

    function cancelEditor() {
        setEditing(null);
        if (creating) setParams(selected ? { note: selected.id } : {});
    }

    async function save(id, title, content) {
        const savedId = await onSave(id, title, content);
        setNotice(id ? "Changes saved." : "Note saved.");
        setActionError(""); setEditing(null); setSearch(""); setSort("newest");
        setParams({ note: savedId }, { replace: true });
    }

    const deleteLock = useRef(false);

    async function deleteSelected() {
        if (!selected || deleteLock.current) return;
        deleteLock.current = true;
        setDeleting(true); setActionError(""); setNotice("");
        try { await onRemove(selected.id); setConfirm(false); setParams({}); setNotice("Note deleted."); }
        catch (err) { setActionError(noteError(err)); }
        finally { deleteLock.current = false; setDeleting(false); }
    }

    async function copySelected() {
        if (!selected) return;
        setActionError(""); setNotice("");
        try { await navigator.clipboard.writeText(`${selected.title}\n\n${selected.content}`); setNotice("Note copied to clipboard."); }
        catch { setActionError("Clipboard access failed. You can still select and copy the note text manually."); }
    }

    return <>
        <div className="page-heading"><div><p className="eyebrow">WORKSPACE / NOTEBOOK</p><h1>My notes</h1><p className="muted text-sm">A record of the problems you solve.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={onReload} disabled={loading || editorOpen || deleting}>Refresh</Button><Button onClick={createNote} disabled={loading || Boolean(error) || editorOpen || deleting}>+ New note</Button></div></div>
        {notice && <p className="message mb-4" role="status">{notice}</p>}
        {actionError && <p className="message error mb-4" role="alert">{actionError}</p>}
        {error && <div role="alert" className="message error mb-4">{error} <Button variant="outline" size="sm" onClick={onReload} disabled={loading}>Retry</Button></div>}
        <div className="notes-grid">
            <Card className="notes-list">
                <div className="p-4 space-y-3"><label className="sr-only" htmlFor="note-search">Search notes</label><Input id="note-search" type="search" value={search} onChange={event => { setSearch(event.target.value); setConfirm(false); }} placeholder="Search your notes…" disabled={editorOpen || deleting} />{search && <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setConfirm(false); }} disabled={editorOpen || deleting}>Clear search</Button>}
                    <div className="flex items-center justify-between gap-2"><span className="text-xs muted" role="status">{loading || error ? "—" : `${visible.length} ${visible.length === 1 ? "note" : "notes"}`}</span><label className="sr-only" htmlFor="note-sort">Sort notes</label><select id="note-sort" className="sort-select" value={sort} onChange={event => { setSort(event.target.value); setConfirm(false); }} disabled={editorOpen || deleting}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option></select></div></div>
                <div className="note-list-items">{loading ? <p className="p-5 muted text-sm" role="status">Loading notes…</p> : error ? <p className="p-5 muted text-sm">Could not load notes.</p> : visible.length === 0 ? <p className="p-5 muted text-sm">{search ? "No matching notes." : "Your notebook is empty."}</p> : visible.map(note => <fieldset disabled={editorOpen || deleting} key={note.id} className="m-0 min-w-0 border-0 p-0"><NoteItem note={note} active={!creating && selected?.id === note.id} onSelect={selectNote} /></fieldset>)}</div>
            </Card>
            {editorOpen && !loading && !error ? <NoteEditor key={creating ? "new" : selected.id} note={creating ? null : selected} onSave={save} onCancel={cancelEditor} /> : <Card className="reader-panel">
                {selected && !loading && !error ? <>
                    <div className="panel-top"><span className="eyebrow">NOTE / {formatDate(selected)}</span><div className="flex flex-wrap gap-2"><Button variant="ghost" size="sm" onClick={copySelected} disabled={deleting}>Copy</Button><Button variant="outline" size="sm" onClick={() => { setEditing(selected.id); setConfirm(false); setNotice(""); }} disabled={deleting}>Edit</Button><Button variant="destructive" size="sm" disabled={deleting} onClick={() => setConfirm(true)}>Delete</Button></div></div>
                    {confirm && <div className="message error m-4" role="alert"><p>Delete this note permanently? This cannot be undone.</p><div className="flex gap-2 mt-3"><Button variant="destructive" size="sm" onClick={deleteSelected} disabled={deleting}>{deleting ? "Deleting…" : "Delete note"}</Button><Button variant="outline" size="sm" onClick={() => setConfirm(false)} disabled={deleting}>Cancel</Button></div></div>}
                    <article className="p-5 sm:p-7"><h2 className="text-2xl font-semibold wrap-break-word leading-snug">{selected.title}</h2><p className="muted text-xs mono mt-2">{wordCount(selected.content)} words</p><div className="note-content mt-7">{selected.content}</div></article>
                </> : <div className="empty-block"><span className="empty-mark" aria-hidden="true">[ ]</span><h2 className="text-lg font-semibold mt-3">{loading ? "Loading notebook…" : error ? "Notebook unavailable" : search ? "No notes found" : "A blank page."}</h2><p className="muted text-sm mt-2">{loading || error ? "" : search ? "Try a different search term." : "Write down something worth remembering."}</p>{!loading && !error && <Button className="mt-5" onClick={createNote}>+ Write a note</Button>}</div>}
            </Card>}
        </div>
    </>;
}
