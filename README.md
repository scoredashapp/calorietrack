# CalorieTrack

Use Node 22.23 or later. Run npm ci and npm start, then open http://localhost:4173. The service listens on loopback only. Run npm test with Chrome installed for the isolated browser smoke test on port 4174.

## Local configuration

Add OPENROUTER_API_KEY and optionally GOOGLE_CLIENT_ID to .env and restart. Register http://localhost:4173 as an authorized JavaScript origin on a Google web OAuth client. Google accounts use their own identity separate from password accounts. The provider handles Google passwords. Email accounts can generate a single-use recovery code under Settings → Security before signing out.

Back up track.db privately while stopped. It stores user records including meals and profile photos, with scrypt password hashes. The database is unencrypted. Keep this server local. Nutrition estimation sends meal descriptions to OpenRouter and its model provider. Check portion assumptions before saving.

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
