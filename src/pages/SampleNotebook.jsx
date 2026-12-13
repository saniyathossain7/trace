import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import NoteItem from "../components/NoteItem";
import { filterNotes, wordCount } from "../lib/notes";
import { sampleNotes } from "../lib/samples";

export default function SampleNotebook() {
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState("newest");
    const [selectedId, setSelectedId] = useState(sampleNotes[0].id);
    const visible = filterNotes(sampleNotes, search, sort);
    const selected = visible.find(note => note.id === selectedId) || visible[0];

    return <div className="wrap workspace-main">
        <div className="page-heading">
            <div><p className="eyebrow">TRACE / SAMPLE NOTEBOOK</p><h1>Explore the notebook.</h1><p className="muted text-sm">Browse example fixes without creating an account.</p></div>
            <Link className="btn btn-outline btn-md" to="/register">Create your notebook</Link>
        </div>
        <p className="message mb-4">Read-only examples. Your private workspace is separate and requires a verified academic email.</p>
        <div className="notes-grid">
            <Card className="notes-list">
                <div className="p-4 space-y-3">
                    <label htmlFor="sample-search">Search examples</label>
                    <Input id="sample-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search example notes…" />
                    {search && <Button variant="ghost" size="sm" onClick={() => setSearch("")}>Clear search</Button>}
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs muted" role="status">{visible.length} {visible.length === 1 ? "example" : "examples"}</span>
                        <label className="sr-only" htmlFor="sample-sort">Sort examples</label>
                        <select id="sample-sort" className="sort-select" value={sort} onChange={event => setSort(event.target.value)}>
                            <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option>
                        </select>
                    </div>
                </div>
                <div className="note-list-items">{visible.map(note => <NoteItem key={note.id} note={note} active={selected?.id === note.id} onSelect={setSelectedId} />)}
                    {!visible.length && <p className="p-5 muted text-sm">No matching examples.</p>}
                </div>
            </Card>
            <Card className="reader-panel" aria-label="Selected example">
                {selected ? <><div className="panel-top"><span className="eyebrow">EXAMPLE NOTE</span><span className="example-label">Read only</span></div>
                    <div className="p-5 sm:p-7"><h2 className="text-2xl font-semibold wrap-break-word">{selected.title}</h2><p className="mono muted text-xs mt-2 mb-6">{wordCount(selected.content)} words</p><div className="note-content">{selected.content}</div></div></>
                    : <div className="empty-block"><p className="empty-mark" aria-hidden="true">[ ]</p><h2 className="font-semibold">No examples found</h2><p className="muted text-sm mt-2">Try a different search term.</p></div>}
            </Card>
        </div>
    </div>;
}
