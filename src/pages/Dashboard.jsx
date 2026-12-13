import { Link } from "react-router-dom";
import { Card } from "../components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Button } from "../components/ui/button";
import { noteStats, filterNotes, formatDate, wordCount } from "../lib/notes";

function StatCard({ label, value, detail }) {
    return <Card className="stat-card"><p className="muted text-sm">{label}</p><p className="stat-value">{value}</p><p className="muted text-xs">{detail}</p></Card>;
}

export default function Dashboard({ user, notes, loading, error, onReload }) {
    const stats = noteStats(notes);
    return <>
        <div className="page-heading"><div><p className="eyebrow">WORKSPACE / OVERVIEW</p><h1>Welcome back.</h1><p className="muted text-sm break-all">{user.email}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={onReload} disabled={loading}>Refresh</Button><Link className="btn btn-primary btn-md" to="/notes?new=1">+ New note</Link></div></div>
        {error && <div role="alert" className="message error mb-5">{error} <Button variant="outline" size="sm" onClick={onReload} disabled={loading}>Retry</Button></div>}
        <div className="grid gap-3 sm:grid-cols-3"><StatCard label="Total notes" value={loading || error ? "—" : stats.total} detail="Your saved discoveries" /><StatCard label="This month" value={loading || error ? "—" : stats.month} detail="Notes created this month" /><StatCard label="Words written" value={loading || error ? "—" : stats.words.toLocaleString()} detail="Across all your notes" /></div>
        <Card className="mt-7"><div className="panel-top"><div><h2 className="font-semibold">Recent notes</h2><p className="muted text-xs mt-1">Pick up where you left off.</p></div><Link className="accent text-sm" to="/notes">View all →</Link></div>
            {loading ? <p role="status" className="p-6 muted text-sm">Loading notes…</p> : error ? <p className="p-6 muted text-sm">Notes could not be loaded.</p> : notes.length === 0 ? <div className="empty-block"><p className="font-semibold">Nothing logged yet.</p><p className="muted text-sm mt-2">Start with an error you solved recently.</p><Link to="/notes?new=1" className="btn btn-outline btn-md mt-4">Write your first note</Link></div> : <Table className="recent-table"><TableHeader><TableRow><TableHead>Note</TableHead><TableHead>Created</TableHead><TableHead>Words</TableHead></TableRow></TableHeader><TableBody>{filterNotes(notes).slice(0, 5).map(note => <TableRow key={note.id}><TableCell><Link className="note-table-link" to={`/notes?note=${encodeURIComponent(note.id)}`}>{note.title}</Link></TableCell><TableCell className="whitespace-nowrap muted">{formatDate(note)}</TableCell><TableCell className="mono muted">{wordCount(note.content)}</TableCell></TableRow>)}</TableBody></Table>}
        </Card>
        <div className="tip mt-6"><span className="mono accent text-xs">TIP /</span><p className="text-sm muted">Use the debugging template when you need a starting point: problem, attempts, root cause, fix, and what you learned.</p></div>
    </>;
}
