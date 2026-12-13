import { Link, NavLink, Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "./ui/button";

export function Brand() {
    return <Link to="/" className="brand"><img src="/favicon.svg" alt="" width="31" height="31" /> trace<span>.</span></Link>;
}

export function PublicLayout({ user, previewMode }) {
    return <div className="site-shell">
        <header className="site-header"><div className="wrap header-inner">
            <Brand />
            <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-5">
                {user ? <Link className="btn btn-primary btn-md" to="/dashboard">Workspace</Link> : <>
                    <NavLink to="/login" className="public-link">Sign in</NavLink>
                    <NavLink to="/register" className="btn btn-outline btn-md">Get started</NavLink>
                </>}
            </nav>
        </div></header>
        {previewMode && <p className="preview-banner" role="status">Frontend preview · No real accounts or cloud storage</p>}
        <main className="flex-1"><Outlet /></main>
        <footer className="site-footer"><div className="wrap flex flex-wrap items-center justify-between gap-3"><span>Trace / Debugging notebook</span><span>Private notes, searchable fixes</span></div></footer>
    </div>;
}

export function WorkspaceLayout({ user, onSignOut, previewMode, children }) {
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [online, setOnline] = useState(navigator.onLine);
    useEffect(() => {
        function update() { setOnline(navigator.onLine); }
        window.addEventListener("online", update);
        window.addEventListener("offline", update);
        return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
    }, []);

    async function handleSignOut() {
        setBusy(true);
        setError("");
        try { await onSignOut(); }
        catch { setError("Could not sign out. Please try again."); }
        finally { setBusy(false); }
    }

    return <div className="site-shell">
        <header className="site-header"><div className="wrap workspace-header">
            <Brand />
            <nav aria-label="Workspace navigation" className="workspace-nav">
                <NavLink end to="/dashboard">Overview</NavLink>
                <NavLink to="/notes">My notes</NavLink>
            </nav>
            <div className="account"><span className="account-email" title={user.email}>{user.email}</span><Button variant="outline" size="sm" onClick={handleSignOut} disabled={busy}>{busy ? "Signing out…" : "Sign out"}</Button></div>
        </div></header>
        {previewMode && <p className="preview-banner" role="status">Frontend preview · Notes and session reset on refresh</p>}
        {!previewMode && !online && <p className="connection-banner" role="status">You appear to be offline. Reconnect before saving or deleting notes.</p>}
        {error && <p className="wrap message error" role="alert">{error}</p>}
        <main className="wrap workspace-main flex-1">{children}</main>
        <footer className="site-footer"><div className="wrap flex flex-wrap justify-between gap-2"><span>Trace / Personal workspace</span><span>Private workspace</span></div></footer>
    </div>;
}
