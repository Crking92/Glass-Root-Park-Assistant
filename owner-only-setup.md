# Owner-only cloud memory

Current rules isolate each Google account's own document. To permit ONLY your account, open Firebase Authentication > Users, find your Google account and copy its User UID. In Firestore Rules, replace only the owner() function in match /parkAssistantMemoriesV1/{uid} with:

```
function owner() {
  return request.auth != null
    && request.auth.uid == 'YOUR_ACTUAL_FIREBASE_UID'
    && request.auth.uid == uid
    && request.auth.token.firebase.sign_in_provider == 'google.com';
}
```

Replace the placeholder before publishing. Preserve the validity/revision checks and all existing plant-data rules. Test your real UID on its own path (allow), another Google UID on its own path (deny), and anonymous access (deny). This is server-side access control for memory, not a restriction on loading public GitHub Pages or signing into Firebase Authentication. Use only nonconfidential information.

The switch remembers Firebase Auth in the personal browser and signs out when turned off. Cloud edits save automatically after memory approval; conflicts preserve unsaved edits without overwriting newer data. Local notes remain separate. Export before discarding unsaved edits.