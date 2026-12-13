import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PublicLayout, WorkspaceLayout } from "./components/Layout";
import Home from "./pages/Home";
import SampleNotebook from "./pages/SampleNotebook";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Notes from "./pages/Notes";
import NotFound from "./pages/NotFound";
import { noteError } from "./lib/notes";
import { canAccess } from "./lib/auth";
import { subscribeAuth, logout, loadNotes, saveNote, removeNote, previewMode } from "@workspace";

function PrivateRoute({ user, children }) {
    const location = useLocation();
    return canAccess(user) ? children : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}

function Workspace({ user, page }) {
    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        loadNotes(user).then(result => {
            if (active) setNotes(result);
        }).catch(err => {
            if (active) setError(noteError(err));
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [user.uid, revision]);

    function reload() { setLoading(true); setError(""); setRevision(value => value + 1); }

    async function handleSave(id, title, content) {
        const savedId = await saveNote(user, id, title, content);
        reload();
        return savedId;
    }

    async function handleRemove(id) {
        await removeNote(user, id);
        // Remove the deleted entry immediately, then refresh the authoritative list.
        setNotes(previous => previous.filter(note => note.id !== id));
        reload();
    }

    const props = { notes, loading, error, onReload: reload };
    return <WorkspaceLayout user={user} onSignOut={logout} previewMode={previewMode}>
        {page === "dashboard"
            ? <Dashboard user={user} {...props} />
            : <Notes {...props} onSave={handleSave} onRemove={handleRemove} />}
    </WorkspaceLayout>;
}

export default function App() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [authError, setAuthError] = useState("");

    useEffect(() => {
        const unsubscribe = subscribeAuth(currentUser => {
            setUser(currentUser);
            setAuthLoading(false);
            setAuthError("");
        }, () => {
            setUser(null);
            setAuthLoading(false);
            setAuthError("Could not restore your session. Try signing in again.");
        });
        return unsubscribe;
    }, []);

    if (authLoading) return <main className="loading-screen"><p role="status">Loading Trace…</p></main>;

    return <>
        {authError && <p className="message error" role="alert">{authError}</p>}
        <Routes>
            <Route element={<PublicLayout user={user} previewMode={previewMode} />}>
                <Route index element={<Home user={user} />} />
                <Route path="demo" element={<SampleNotebook />} />
                <Route path="login" element={<AuthPage key="login" mode="login" user={user} />} />
                <Route path="register" element={<AuthPage key="register" mode="register" user={user} />} />
                <Route path="*" element={<NotFound />} />
            </Route>
            {/* A keyed workspace clears all note state when the signed-in UID changes. */}
            <Route path="dashboard" element={<PrivateRoute user={user}><Workspace key={user?.uid} user={user} page="dashboard" /></PrivateRoute>} />
            <Route path="notes" element={<PrivateRoute user={user}><Workspace key={user?.uid} user={user} page="notes" /></PrivateRoute>} />
        </Routes>
    </>;
}
