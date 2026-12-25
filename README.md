<img src="public/brand/kal-nahi-hindi.svg" alt="कल नहीं" height="72">

# Kal Nahi, "not tomorrow"

Take a photo of the official letter you have been putting off. Kal Nahi shows what it wants and by when, points to the exact line, asks one question in Hindi or English, and gives you a reply ready to send.

Made for the Sarvam Year-End Hackathon 2026, Stop Procrastinating track.

## What it does

1. **Reads the letter.** A photo or a PDF, in Hindi or English.
2. **Shows the last date** and how it was counted, with the line marked on your own letter.
3. **Asks when it is not sure.** A smudged number, two dates or no date becomes a question and never a guess.
4. **Asks one question.** Speak, type or tap.
5. **Writes the reply** and shows it in your language, so you know what you are sending.
6. **Checks the paper** you want to send with it: the right one, your name, the whole page.
7. **You send it** from your own email or phone. Nothing is sent for you.

Letters that ask for a PIN, an OTP or money today get a warning.

## Try it

You need Node 22 or newer and a Sarvam API key.

```bash
npm install
cp .env.example .env.local   # put your key in this file
npm run dev                  # http://localhost:3040
```

Seven sample letters open without using any credit, because they were read once and saved. All companies, people and numbers in them are made up.

It opens with a short tour: your language, what the app does, and the kind of letter you have. The layout changes with the screen: one column on a phone, a slim menu and two columns on a tablet, and on a laptop your letter stays open beside the reply. On a laptop you can also drop a file on the window.

## The Android app

The same screens, built into an app with Capacitor, plus things a browser cannot do well: a real notification for reminders, the phone's own share menu with your paper attached, and the back button.

You need Node 24, Java 21 and the Android SDK (platform 36).

```bash
npm run app -- https://your-server.example   # builds the screens and copies them into android/
cd android && ./gradlew assembleDebug        # app/build/outputs/apk/debug/app-debug.apk
```

The app talks to your own Kal Nahi server, which holds the Sarvam key. The key is never in the app. To test against your computer, use `http://localhost:3040` as the address and run `adb reverse tcp:3040 tcp:3040`.

## How Sarvam is used

| Part | Used for |
|---|---|
| Document AI, Extract | The facts in the letter, and where each one is on the page |
| Document AI, Parse | A second reading. A value counts only when both readings show it. Also reads the paper you attach |
| Sarvam 105B | The simple explanation, and one sentence with what you added |
| Prism | Kind of letter, warning signs, your yes or no, and whether each sentence is true |
| Saaras | Your spoken answer |
| Mayura | Your own words in the other language |
| Bulbul | Reads the letter and the reply aloud |

## What the code decides, not the model

- The last date is counted in code. Any limit under 10 days is always confirmed with you.
- The greeting, letter number, amount and request are fixed sentences.
- Every number, date and day in the reply must be in the letter or in what you said. If a check fails, the sentence is left out.

## Your data

- Letters and replies are saved in your browser, or inside the Android app. There is no account.
- Photos go to Sarvam to be read and can stay there for 45 days. Voice and text also go to Sarvam. How long they stay depends on the data policy set in the Sarvam workspace.
- Cover anything you do not want to share before you take the photo.

## The logo

The first letter, क, is an envelope, and its flap is a tick: a letter that has been answered. Files are in `public/brand` and `public/icons`.

## Checks

```bash
npm test
```

This tests the date rules, the fact matching and saved readings of 16 made-up letters against their right answers.

## Limits

- It helps you answer a letter. It is not legal advice, and it does not say who is right.
- Hindi and English only for now.
- The public link reads a small number of new letters a day, because every reading costs money. Samples always work.
