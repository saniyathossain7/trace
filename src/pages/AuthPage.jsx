import { useState, useRef } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { authMessage, isValidEmail } from "../lib/auth";
import { login, register, resend, resetPassword, configured } from "../lib/firebase";

export default function AuthPage({ mode, user }) {
    const isRegister = mode === "register";
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const submitting = useRef(false);

    async function submit(action) {
        if (submitting.current) return;
        setError("");
        setNotice("");
        if (!isValidEmail(email)) { setError("Enter a valid email address."); return; }
        if (action !== "reset" && password.length < 6) { setError("Enter a password with at least six characters."); return; }
        submitting.current = true;
        setBusy(true);
        try {
            if (action === "reset") { setNotice(await resetPassword(email)); setPassword(""); }
            else if (action === "register") { setNotice(await register(email, password)); setPassword(""); }
            else if (action === "resend") { setNotice(await resend(email, password)); setPassword(""); }
            else { await login(email, password); }
        } catch (err) { setError(authMessage(err)); }
        finally { submitting.current = false; setBusy(false); }
    }

    const from = location.state?.from;
    const destination = typeof from === "string" && /^\/(dashboard|notes)(?:\?|$)/.test(from) ? from : "/dashboard";
    if (user) return <Navigate to={destination} replace />;

    return <div className="auth-wrap"><Card className="auth-card">
        <p className="eyebrow accent">{isRegister ? "NEW ACCOUNT" : "PRIVATE WORKSPACE"}</p>
        <h1 className="text-3xl font-semibold tracking-tight mt-3">{isRegister ? "Create your notebook" : "Welcome back"}</h1>
        <p className="muted text-sm mt-2 leading-relaxed">{isRegister ? "Create an account and verify your email to open your workspace." : "Sign in to access your personal debugging notes."}</p>
        {!configured && <p role="alert" className="message error mt-4">Firebase is not configured. Copy .env.example to .env.local and add your web app configuration.</p>}
        <>
            <form className="space-y-4 mt-6" onSubmit={event => { event.preventDefault(); submit(isRegister ? "register" : "login"); }}>
                <div><label htmlFor="email">Email address</label><Input id="email" type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.com" autoComplete="email" required disabled={busy || !configured} /></div>
                <div><label htmlFor="password">Password</label><div className="password-row"><Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} minLength={6} required disabled={busy || !configured} /><Button size="sm" variant="ghost" aria-pressed={showPassword} disabled={busy} onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</Button></div></div>
                {error && <p className="message error" role="alert">{error}</p>}
                {notice && <p className="message" role="status">{notice}</p>}
                <Button className="w-full" type="submit" disabled={busy || !configured}>{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}</Button>
                {!isRegister && <Button className="w-full" variant="ghost" disabled={busy || !configured} onClick={() => submit("reset")}>Forgot password? (enter your email)</Button>}
                {!isRegister && <Button className="w-full" variant="ghost" disabled={busy || !configured} onClick={() => submit("resend")}>Resend verification (enter credentials above)</Button>}
            </form>
            <p className="text-sm muted mt-6">{isRegister ? "Already registered? " : "New to Trace? "}<Link className="accent underline underline-offset-4" state={location.state} to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create account"}</Link></p>
        </>
    </Card></div>;
}
