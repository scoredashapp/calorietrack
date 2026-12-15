# CalorieTrack

Use Node 22.23 or later. Run npm ci and npm start, then open http://localhost:4173. The service listens on loopback only. Run npm test with Chrome installed for the isolated browser smoke test on port 4174.

## Local configuration

Add OPENROUTER_API_KEY and GEMINI_API_KEY to .env and restart. Edit only client_id in google-login.json to replace the Google web client. This public identifier is read on each request. Reload the login page after changes. Never commit or upload the OAuth client secret. The authorized JavaScript origins are https://calorie.hemnity.in and http://localhost:4173. Google accounts use their own identity separate from password accounts. The provider handles Google passwords. Email accounts can generate a single-use recovery code under Settings → Security before signing out.

Back up track.db privately while stopped. It stores user records including meals and profile photos, with scrypt password hashes. The database is unencrypted. Keep the database and .env outside the document root. Nutrition estimation sends meal descriptions to OpenRouter and its model provider. Check portion assumptions before saving.

Reminders are in-app only and depend on the page staying active. Fitness data transfer uses CSV import for daily activity and JSON export. Weight is in kg and height in cm. Weeks start on Monday. The bundled PNGs are ready to use. assets.cjs documents their original extraction from temporary reference files.

## Voice typing

Set GEMINI_API_KEY in .env and restart. In Add meal, tap Voice typing, allow microphone access and tap Stop. Up to 60 seconds of audio go to Google Gemini for transcription. Recordings are not saved in SQLite. Cancel during recording discards the audio. Check the transcript before estimating nutrition.

For an optional live transcription test on macOS with ffmpeg and Chrome, run the following. This sends synthetic speech to Gemini and may consume API quota.

```sh
say -o /tmp/ctvoice.aiff "I had two bananas and one glass of milk"
ffmpeg -y -i /tmp/ctvoice.aiff -ar 44100 -ac 1 /tmp/ctvoice.wav
DB=:memory: PORT=4174 node --env-file=.env server.cjs &
pid=$!
sleep 1
node voice-test.cjs
kill "$pid"
```

Voice typing automatically sends the resulting meal description to OpenRouter for per-food estimates. Typed meals use Calculate each food. Edit individual nutrients under each food to update the combined totals. Recalculate after changing the description.

For the live four-food integration test, start an isolated server on 4174 as above with both keys configured. Run the following before stopping it.

```sh
say -r 165 -o /tmp/ctfour.aiff "Four apples, six bananas, one hundred grams of oats, and half a kilogram of biryani."
ffmpeg -y -i /tmp/ctfour.aiff -ar 44100 -ac 1 /tmp/ctfour.wav
node items-test.cjs
```


## cPanel deployment

Use Node 24 production mode. Run npm ci and npm run build. Deploy the contents of dist to the private calorietrack-service application directory with app.js as startup file. Keep the server-only .env and track.db in place and restart the application. The separate document root is calorie.hemnity.in. Enable Force HTTPS Redirect for the subdomain. Keep private database backups before upgrades.
