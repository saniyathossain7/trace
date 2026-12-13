// Public example data only. Never read private notes for the sample notebook.
export const sampleNotes = [
    {
        id: "permissions",
        title: "Firestore permission denied",
        content: "Problem:\nReading notes returned a permission error.\n\nRoot cause:\nThe query did not constrain results to the current user's UID. Firestore security rules are not filters.\n\nFix:\nquery(collection(db, \"notes\"), where(\"userId\", \"==\", user.uid))\n\nWhat I learned:\nA query must satisfy the access rules for every possible result.",
        createdAt: Date.UTC(2026, 11, 10)
    },
    {
        id: "state",
        title: "React list not updating",
        content: "Problem:\nA newly added item did not appear in the interface.\n\nRoot cause:\nThe existing state array was mutated instead of replaced.\n\nFix:\nsetItems(previous => [...previous, newItem]);\n\nWhat I learned:\nUse immutable updates and derive the next state from the previous state.",
        createdAt: Date.UTC(2026, 11, 8)
    },
    {
        id: "routing",
        title: "Page refresh returns 404",
        content: "Problem:\nNavigation worked in development, but refreshing a nested route on a static host returned 404.\n\nRoot cause:\nThe host tried to resolve the route as a physical file.\n\nFix:\nConfigure a rewrite to index.html so React Router can resolve application routes.\n\nWhat I learned:\nTest direct links and browser refreshes after deployment, not only client-side navigation.",
        createdAt: Date.UTC(2026, 11, 6)
    }
];
