import { Link } from "react-router-dom";
export default function NotFound() {
    return <div className="wrap empty-block py-24"><p className="eyebrow accent">404 / NOT FOUND</p><h1 className="text-3xl font-semibold mt-4">This page doesn't exist.</h1><p className="muted mt-3">The link may be incorrect or outdated.</p><Link className="btn btn-primary btn-md mt-6" to="/">Back to home</Link></div>;
}
