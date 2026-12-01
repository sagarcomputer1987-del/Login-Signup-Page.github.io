# Nexora – Premium Login & Signup Website

Pure HTML5, CSS3 and vanilla JavaScript. Google Fonts (Inter, Space Grotesk) and Lucide icons load from a CDN, so you need an internet connection the first time you open it. No build step, no frameworks.

```
project/
├── index.html            Landing page
├── login.html            Sign in
├── signup.html           Create account
├── forgot-password.html  Password reset request
├── css/style.css         All styling and animations
├── js/main.js            Particles, ripple, nav, page transitions, dialogs
├── js/validation.js      Real-time validation and password strength
├── js/auth.js            Auth provider layer (demo / Supabase / Firebase)
└── assets/images/        Favicon
```

## Run on Windows

1. Right-click the ZIP and choose **Extract All…** (do not run it from inside the ZIP).
2. Easiest: double-click `index.html`. It opens in your default browser.
3. Recommended (needed for real OAuth redirects): serve it locally. Pick one:
   - **VS Code**: install the *Live Server* extension, open the folder, click **Go Live**.
   - **Python**: open PowerShell in the folder and run `python -m http.server 5500`, then visit http://localhost:5500
   - **Node**: `npx serve .` and open the printed URL.

## Demo mode

By default `provider: 'demo'` in `js/auth.js`. It simulates network delay and success so you can review the UI. **It does not create real accounts or sessions.** Type an email starting with `fail@` to preview the error state. Social buttons show an "not connected" notice until you configure OAuth.

## Connect real authentication

### Option A: Supabase (works as-is)

1. Create a project at https://supabase.com.
2. In **Project Settings → API** copy the **Project URL** and the **anon public** key.
3. In `js/auth.js` set:
   ```js
   provider: 'supabase',
   supabase: { url: 'https://YOUR-PROJECT.supabase.co', anonKey: 'YOUR_ANON_PUBLIC_KEY' },
   ```
   The anon key is designed to be public. **Never** paste the `service_role` key into this project.
4. In **Authentication → URL Configuration** add your site URL (for example `http://localhost:5500`) to *Site URL* and *Redirect URLs*.
5. In **Authentication → Providers → Email** keep "Confirm email" on.
6. For Google/Apple: enable the provider in **Authentication → Providers**, add the client ID and secret *in the Supabase dashboard* (never in this code), then set `oauth: { google: true, apple: true }` in `js/auth.js`.
7. Protect your data with Row Level Security policies on every table.

The included code keeps tokens in `sessionStorage` (or `localStorage` when "Remember me" is ticked). For a production app, use `supabase-js` or an httpOnly cookie issued by your own backend, which is safer against XSS.

### Option B: Firebase Authentication

1. Create a project at https://console.firebase.google.com and enable **Authentication → Sign-in method** (Email/Password, Google, Apple).
2. Add your domain under **Authentication → Settings → Authorized domains**.
3. Add the Firebase Web SDK (modular, via CDN `<script type="module">`) and replace the `firebase` object in `js/auth.js` with calls to `createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `sendPasswordResetEmail`, `updateProfile` and `signInWithPopup(auth, new GoogleAuthProvider())`. Keep the same four methods (`signIn`, `signUp`, `reset`, `oauth`) so the pages keep working, then set `provider: 'firebase'`. Firebase web config values are public identifiers, not secrets. Note: module scripts need a local server (see above), not a double-click.

### Option C: Your own backend

Add a provider object to `js/auth.js` that `fetch`es your API over HTTPS. The server must hash passwords with Argon2id or bcrypt, rate-limit attempts, and issue sessions in httpOnly, Secure, SameSite cookies.

## Security notes

- The browser never stores or hashes passwords; they travel only over HTTPS to the auth provider, which hashes them.
- Client validation is for usability only. Enforce the same rules on the server (Supabase password policy, Firebase, or your API).
- The password reset page gives the same reply whether or not the email exists, to prevent account enumeration.
- Serve the site over HTTPS in production and add a Content-Security-Policy header allowing your auth domain, `fonts.googleapis.com`, `fonts.gstatic.com` and `unpkg.com`. For stricter setups, download `lucide.min.js` and host it yourself.
- Add CAPTCHA/rate limiting at your provider for signup and login.

## Customising

Colours, spacing and fonts are CSS variables at the top of `css/style.css`. Animations respect the visitor's "reduce motion" setting.
