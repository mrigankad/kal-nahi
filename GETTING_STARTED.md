# Getting started

Ten minutes from an empty folder to your first letter.

## 1. Open it with the sample letters

You need Node 22 or newer. You do not need a key for this step.

```bash
git clone https://github.com/mrigankad/kal-nahi.git
cd kal-nahi
npm install
npm run dev
```

Open http://localhost:3040. The first visit starts with a short tour. At the end, choose **See a sample**.

Eight sample letters are included: a health claim, an electricity bill, a bank KYC notice, a Hindi letter, a Tamil letter, one with a smudged number, one with two dates and one that looks fake. Each was read once and saved, so opening them costs nothing. Writing a reply, speaking and listening need a key.

## 2. Add your Sarvam key

1. Make a key at [indus.sarvam.ai/key-management](https://indus.sarvam.ai/key-management).
2. Copy the example file and put the key in it.

```bash
cp .env.example .env.local
```

3. Stop the server and start it again.

The key stays on the server. It never reaches the browser or the Android app, and `.env.local` is ignored by git.

## 3. Read a real letter

Choose **New letter** and take a photo, pick a picture or drop a PDF. Cover anything private first. The photo goes to Sarvam to be read and can stay there for 45 days.

A photo reads best when the whole page is in view and the light is even.

## 4. Put it on your phone

**In the browser.** Phones only allow the camera and the microphone on a secure address, so use a deployed copy (step 5) and open it on the phone.

**The ready-made app.** Download the APK from the [latest release](https://github.com/mrigankad/kal-nahi/releases/latest). It uses the public copy at kal-nahi.vercel.app.

**Your own Android build.** You need Node 24, Java 21 and the Android SDK, platform 36.

```bash
npm run app -- https://your-server.example
cd android && ./gradlew assembleDebug
```

The file is `android/app/build/outputs/apk/debug/app-debug.apk`. To test against your own computer, use `http://localhost:3040` as the address and run `adb reverse tcp:3040 tcp:3040`.

## 5. Put it online

Any host that runs Next.js will do.

With Docker, on any computer or server:

```bash
docker run -p 3040:3040 -e SARVAM_API_KEY=your-key ghcr.io/mrigankad/kal-nahi
```

On Vercel:

```bash
vercel link
vercel env add SARVAM_API_KEY production
vercel deploy --prod
```

A public link spends your credit, so there are limits on each day and each person. Change them with `DAILY_LETTERS`, `LETTERS_PER_PERSON`, `DAILY_CALLS` and `CALLS_PER_HOUR`.

## If something goes wrong

| What you see | What it means |
|---|---|
| "The app cannot sign in to Sarvam" | `SARVAM_API_KEY` is missing, or the server was not restarted |
| "Today's limit is reached" | The daily number of new letters is used up. Samples still open |
| The camera does not start | The page is not on `https` or `localhost`, or the permission was refused |
| The app cannot reach the server | The address given to `npm run app` was wrong, or `adb reverse` is not running |
