import { Link } from "react-router-dom";
import { Card } from "../components/ui/card";

export default function Home({ user }) {
    return <div className="wrap landing">
        <section className="hero-grid">
            <div className="hero-copy">
                <p className="eyebrow"><span className="status-dot" /> A NOTEBOOK FOR DEVELOPERS</p>
                <h1>Every bug teaches<br className="hidden sm:block" /> something<span className="accent">.</span></h1>
                <p className="hero-lead">Keep a record of the errors you encounter, the fixes that work, and the things you learn along the way.</p>
                <div className="flex flex-wrap gap-3 mt-7"><Link className="btn btn-primary btn-md" to={user ? "/dashboard" : "/register"}>{user ? "Open workspace" : "Start your notebook"} <span aria-hidden="true">↗</span></Link>{!user && <Link className="btn btn-outline btn-md" to="/login">Sign in</Link>}<Link className="btn btn-outline btn-md" to="/demo">Explore sample notebook</Link></div>
                <p className="text-xs muted mt-5">A campus workspace for developers with verified academic email accounts under ac.bd.</p>
            </div>
            <Card className="example-card">
                <div className="panel-top"><span className="eyebrow">EXAMPLE NOTE / 01</span><span className="example-label">Sample</span></div>
                <div className="p-5 sm:p-7"><p className="mono text-xs accent mb-3">firestore / debugging</p><h2 className="text-xl font-semibold mb-5">Permission denied</h2>
                    <div className="example-body"><p className="eyebrow">PROBLEM</p><p>Reading notes returned a missing or insufficient permissions error.</p><p className="eyebrow">ROOT CAUSE</p><p>The query didn't include the current user's UID.</p><p className="eyebrow">FIX</p><pre>{'where("userId", "==", user.uid)'}</pre><p className="eyebrow">WHAT I LEARNED</p><p>Firestore rules are not filters.</p></div>
                </div>
                <div className="sample-footer mono">title · content · createdAt</div>
            </Card>
        </section>
        <section className="feature-section" aria-labelledby="features-heading"><div><p className="eyebrow">THE WORKFLOW</p><h2 id="features-heading" className="section-title">A little better with every fix.</h2></div>
            <div className="grid gap-4 sm:grid-cols-3 mt-5">{[
                ["01", "Capture", "Write down the error and what you were trying to do."],
                ["02", "Understand", "Record the root cause, failed attempts and the solution."],
                ["03", "Find it again", "Search your own notes instead of debugging the same problem twice."]
            ].map(([n, title, description]) => <Card key={n} className="p-5"><span className="mono accent text-xs">{n} /</span><h3 className="mt-3 font-semibold">{title}</h3><p className="text-sm muted mt-2 leading-relaxed">{description}</p></Card>)}</div>
        </section>
    </div>;
}
