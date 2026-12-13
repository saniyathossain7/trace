export function isValidEmail(email) {
    return /^[^\s@]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/i.test(typeof email === "string" ? email.trim() : "");
}

export function isAcBdEmail(email) {
    if (!isValidEmail(email)) return false;
    const domain = email.trim().split("@")[1].toLowerCase();
    return domain === "ac.bd" || domain.endsWith(".ac.bd");
}

export function canAccess(user) {
    return Boolean(user?.emailVerified === true && isAcBdEmail(user.email));
}

export function authMessage(error) {
    const messages = {
        "auth/user-disabled": "This account has been disabled.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/invalid-credential": "The email or password is incorrect.",
        "auth/email-already-in-use": "That email already has an account. Sign in instead.",
        "auth/weak-password": "Use a password with at least six characters.",
        "auth/too-many-requests": "Too many attempts. Try again later.",
        "auth/network-request-failed": "Could not connect. Check your internet connection.",
        "auth/operation-not-allowed": "Email/password sign-in is not enabled in Firebase."
    };
    return messages[error?.code] || (error?.code ? "Authentication failed. Please try again." : error?.message || "Something went wrong.");
}
