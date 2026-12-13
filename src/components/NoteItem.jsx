import { formatDate } from "../lib/notes";

export default function NoteItem({ note, active, onSelect }) {
    return <button type="button" className={`note-item ${active ? "selected" : ""}`} onClick={() => onSelect(note.id)} aria-pressed={active}>
        <span className="note-item-title">{note.title}</span>
        <span className="note-preview">{note.content.replace(/\s+/g, " ")}</span>
        <span className="note-date">{formatDate(note)}</span>
    </button>;
}
