# CalorieTrack

Use Node 22.23 or later. Run npm ci and npm start, then open http://localhost:4173. The service listens on loopback only. Run npm test with Chrome installed for the isolated browser smoke test on port 4174.

## Local configuration

Each user adds their own Gemini key in **Settings → Gemini API** after signing in. There is no shared AI key or OpenRouter dependency. Edit only client_id in google-login.json to replace the Google web client. This public identifier is read on each request. Reload the login page after changes. Never commit or upload the OAuth client secret. The authorized JavaScript origins are https://calorie.hemnity.in and http://localhost:4173. Google accounts use their own identity separate from password accounts. The provider handles Google passwords. Email accounts can generate a single-use recovery code under Settings → Security before signing out.

Back up track.db and .gemini-encryption-key privately while stopped. It stores user records including meals and profile photos, with scrypt password hashes. Health data is unencrypted; API keys live in a separate account-scoped table and are encrypted with AES-256-GCM. The wrapping key is generated in .gemini-encryption-key (0600), separate from SQLite and outside public/. Preserve that file across restarts and deployments: losing it makes saved API keys unreadable. Optionally set GEMINI_ENCRYPTION_KEY_FILE to a persistent private absolute path. Keep the database and .env outside the document root. Nutrition estimation sends meal descriptions to Google Gemini using the signed-in user’s key. Check portion assumptions before saving.

Reminders are in-app only and depend on the page staying active. Fitness data transfer uses CSV import for daily activity and JSON export. Weight is in kg and height in cm. Weeks start on Monday. The bundled PNGs are ready to use. assets.cjs documents their original extraction from temporary reference files.

## Voice typing

Save and validate your own key in Settings → Gemini API. In Add meal, tap Voice typing, allow microphone access and tap Stop. Up to 60 seconds of audio go to Google Gemini for transcription. Recordings are not saved in SQLite. Cancel during recording discards the audio. Check the transcript before estimating nutrition.

For an optional live transcription test on macOS with ffmpeg and Chrome, run the following. Set GEMINI_TEST_API_KEY privately in .env for these optional scripts. This sends synthetic speech to Gemini and may consume API quota.

```sh
say -o /tmp/ctvoice.aiff "I had two bananas and one glass of milk"
ffmpeg -y -i /tmp/ctvoice.aiff -ar 44100 -ac 1 /tmp/ctvoice.wav
DB=:memory: PORT=4174 node --env-file=.env server.cjs &
pid=$!
sleep 1
node --env-file-if-exists=.env voice-test.cjs
kill "$pid"
```

Voice typing automatically sends the resulting meal description to Gemini for per-food estimates, using the same user key. Typed meals use Calculate each food. Edit individual nutrients under each food to update the combined totals. Recalculate after changing the description.

For the live four-food integration test, start an isolated server on 4174 as above with GEMINI_TEST_API_KEY set in your test process. Run the following before stopping it.

```sh
say -r 165 -o /tmp/ctfour.aiff "Four apples, six bananas, one hundred grams of oats, and half a kilogram of biryani."
ffmpeg -y -i /tmp/ctfour.aiff -ar 44100 -ac 1 /tmp/ctfour.wav
node --env-file-if-exists=.env items-test.cjs
```


## cPanel deployment

Use Node 24 production mode. Run npm ci and npm run build. Deploy the contents of dist to the private calorietrack-service application directory with app.js as startup file. Keep the server-only .env, track.db and .gemini-encryption-key in place and restart the application. The separate document root is calorie.hemnity.in. Enable Force HTTPS Redirect for the subdomain. Keep private database backups before upgrades.

## Personal Gemini API setup

Open Settings → Gemini API for setup instructions and the Google AI Studio key link. Save runs a real generateContent request; only a successful response replaces the saved key. Failed validation preserves the previous key. The screen shows the masked key, last successful check, model, explicit show/hide, recheck and remove controls. Keys never enter profile exports or browser storage. Authenticated requests scope all key operations to the session account.

Both nutrition estimation and audio transcription use gemini-3.5-flash-lite, listed as free-tier eligible in Google’s current pricing documentation: https://ai.google.dev/gemini-api/docs/pricing. Availability, region and quota are controlled by Google. The API cannot verify a project’s billing plan: users must choose a free-tier project in AI Studio to avoid paid usage. Rate limits, permission failures, service errors and incomplete responses are surfaced without echoing provider errors or credentials. Google may use free-tier content to improve its products.

`npm test` runs isolated Gemini integration tests with a mocked provider, followed by the original browser smoke test. Optional voice/items scripts validate a per-user key from GEMINI_TEST_API_KEY before exercising live requests. Tests use a separate database; never use the live database for test accounts.
