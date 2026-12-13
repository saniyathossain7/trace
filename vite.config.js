import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
    const requested = process.env.TRACE_FRONTEND_PREVIEW === "1";
    const preview = mode === "mp5" || requested;
    // A hosted frontend milestone must never replace the production workspace.
    if ((requested || (preview && process.env.VERCEL === "1")) && process.env.VERCEL_ENV !== "preview") {
        throw new Error("The frontend preview can only be deployed to a Vercel Preview environment.");
    }
    return {
        plugins: [react(), tailwindcss()],
        resolve: {
            alias: {
                "@workspace": fileURLToPath(new URL(preview ? "./src/lib/preview.js" : "./src/lib/firebase.js", import.meta.url))
            }
        }
    };
});
