# Voice Agent

REST API that places an outbound phone call via Twilio, runs a scripted Q&A
through the call, saves every answer (speech-to-text) into MongoDB, and returns
the full transcript in the API response.

## Stack

- Node.js + Express
- Twilio Programmable Voice (`<Gather input="speech">`)
- MongoDB (`local` database, `transcripts` collection)

## How it works

1. `POST /api/call { "to": "+1555..." }` triggers `client.calls.create` to dial out.
2. When the callee picks up, Twilio fetches `/voice/answer` and gets TwiML that
   plays an intro and asks **question 1** with `<Gather input="speech">`.
3. After the user stops speaking, Twilio POSTs the transcribed `SpeechResult` to
   `/voice/gather?index=N`. We persist that answer in Mongo and return TwiML for
   the next question, and so on until all questions are done.
4. Twilio's status callback hits `/voice/status`. When the call reaches a
   terminal state (`completed`, `failed`, `busy`, `no-answer`, `canceled`) we
   finalize the DB doc and resolve the Promise that the original REST request
   is awaiting, so the API caller receives the transcript synchronously.

## Setup

```bash
npm install
```

Edit `.env` (already pre-filled with your Twilio creds) and set:

- `TWILIO_FROM_NUMBER` — a Twilio phone number on your account that can place outbound calls.
- `PUBLIC_BASE_URL` — a public HTTPS URL that Twilio can hit. In development, use [ngrok](https://ngrok.com/):

```bash
ngrok http 3000
# copy the https URL into PUBLIC_BASE_URL in .env
```

Make sure MongoDB is running locally:

```bash
mongod
```

## Run

```bash
npm start
```

## Trigger a call

```bash
curl -X POST http://localhost:3000/api/call \
  -H 'Content-Type: application/json' \
  -d '{ "to": "+15551234567" }'
```

The request **blocks until the call ends**, then returns:

```json
{
  "callSid": "CAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "to": "+15551234567",
  "from": "+15005550006",
  "status": "completed",
  "transcript": [
    { "questionIndex": 0, "question": "...", "answer": "...", "confidence": 0.93, "capturedAt": "..." }
  ],
  "raw": { "_id": "...", "callSid": "...", "answers": [...], "createdAt": "...", "completedAt": "..." }
}
```

You can also fetch a saved transcript later:

```bash
curl http://localhost:3000/api/transcripts/CAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

## Customising the questions

Edit `config/questions.js`. The `intro`, `outro`, and the `questions` array are
all you need to change.

## Notes / gotchas

- Twilio trial accounts can only call **verified** numbers.
- `PUBLIC_BASE_URL` must be reachable from the public internet (Twilio cannot
  reach `localhost`). Update it any time your ngrok URL changes.
- The default `CALL_TIMEOUT_MS` is 5 minutes — increase if your script is long.
- Speech recognition uses Twilio's built-in STT (`speechModel: phone_call`). For
  better accuracy in production, consider `experimental_conversations` or
  recording the call and using a dedicated STT provider.
