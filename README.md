<div align="center">

<img src="public/brand/kal-nahi-hindi.svg" alt="कल नहीं" height="84">

### Answer the letter you keep putting off, today

Take a photo of an official letter. Kal Nahi shows what it wants and by when,<br>asks you one question in your own language, and gives you a reply ready to send.

**[Open the app](https://kal-nahi.vercel.app)** &nbsp;&nbsp;·&nbsp;&nbsp; **[Get it for Android](https://github.com/mrigankad/kal-nahi/releases/latest)** &nbsp;&nbsp;·&nbsp;&nbsp; **[Watch the film](https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@v0.2.0/docs/media/kal-nahi-film.mp4)** &nbsp;&nbsp;·&nbsp;&nbsp; **[Run it yourself](GETTING_STARTED.md)**

<a href="https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@v0.2.0/docs/media/kal-nahi-film.mp4"><img src="docs/media/hero.webp" alt="Letters pile up in a drawer, the days run out, and then Kal Nahi reads one, matches every fact and writes the reply. Click to watch the 72 second film with sound." width="100%"></a>

<sub>Click for the short film, 72 seconds, with sound. <a href="https://youtu.be/2GU1akBgNKg">The full story of version 0.3 is on YouTube, 2 minutes 53 seconds</a></sub>

</div>

## Why

*Kal karti hoon.* I will do it tomorrow. "Kal nahi" means "not tomorrow".

An insurer wants one more paper. The bank wants your KYC. The letter is hard to read, so it goes in a drawer, and the last date passes there. The hard part is starting, so Kal Nahi does the starting: it tells you what the letter wants, and the reply is already written.

Made for the Sarvam Year-End Hackathon 2026, Stop Procrastinating track.

## See it work

<table>
<tr>
<td width="33%"><img src="docs/media/tour.webp" alt="The first visit: choose a language, see what the app does, say what kind of letter you have"></td>
<td width="33%"><img src="docs/media/reply.webp" alt="A health claim letter goes from what it wants, to the line it came from, to one question, to a reply marked as sent"></td>
<td width="33%"><img src="docs/media/careful.webp" alt="A smudged number becomes a question, two dates become a choice, and a letter asking for money gets a warning"></td>
</tr>
<tr>
<td valign="top"><b>The first visit</b><br>Your language, what the app does, and the letter you have.</td>
<td valign="top"><b>Letter to reply</b><br>What they want, the exact line, one question, and the reply.</td>
<td valign="top"><b>When it is not sure</b><br>A smudge or two dates becomes a question. A fake gets a warning.</td>
</tr>
</table>

### Already on your phone? Share it

<a href="https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@v0.2.0/docs/media/kal-nahi-share.mp4"><img src="docs/media/share.webp" alt="A letter in Google Photos is shared to Kal Nahi, which reads it, shows the last date and the exact line, asks one question and writes the reply" width="380"></a>

Press Share on a photo or PDF and choose Kal Nahi. This is the Android app reading a made-up letter from Google Photos. The waiting time is cut short. [Watch it with sound, 26 seconds](https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@v0.2.0/docs/media/kal-nahi-share.mp4).

### In eleven languages

<img src="docs/media/languages.webp" alt="The same app in Bengali, Tamil, Telugu, Malayalam and Gujarati" width="100%">

हिन्दी · English · বাংলা · मराठी · తెలుగు · தமிழ் · ગુજરાતી · ಕನ್ನಡ · മലയാളം · ਪੰਜਾਬੀ · ଓଡ଼ିଆ

Every screen, the question, the voice that reads it and your spoken answer work in all eleven. The letter itself can be written in any of them. A Hindi letter is answered in Hindi and all others in English, and the app tells you in your language what the reply says.

### On a laptop

<img src="docs/media/laptop.webp" alt="On a laptop the letter stays open beside the reply, with the lines that matter marked" width="100%">

On a laptop, your letter stays open beside the reply and you can drop a file on the window. A tablet gets two columns, and a phone gets one.

## How it works

<img src="docs/media/how.webp" alt="Six steps. You take a photo. Sarvam reads it twice. Plain code counts the last date. Sarvam asks one question. Code checks every fact in the reply. You send it." width="100%">

### What the code decides, not the model

A wrong date can cost someone their claim. So these parts are plain code, with tests:

- **The last date** is counted in code. Any limit under 10 days is always confirmed with you.
- **The main sentences** of the reply (greeting, letter number, amount, request) are fixed.
- **Every number, date and day** in the reply must be in the letter or in what you said. If a check fails, that sentence is left out.
- **Nothing is sent for you.** You read the reply and send it from your own email or phone.

### How Sarvam is used

| Part | Used for |
|---|---|
| Token Factory | Runs Gemma 4, an open model, as the second writer (`lib/sarvam.ts`). It takes over when 105B is busy or down, and gets one try when 105B's explanation fails the checks twice. Its text passes the same checks |
| Document AI, Extract | The facts in the letter, and where each one is on the page |
| Document AI, Parse | A second reading to check the first. Also reads the paper you attach |
| Sarvam 105B | The simple explanation, the same in your language, and one sentence with what you added |
| Prism | Kind of letter, warning signs, your yes or no, whether each sentence is true, and whether a translation still means the same |
| Dictate | Your spoken answer, the way you meant it. Say "Tuesday, no sorry, Wednesday" and it writes Wednesday. The code uses the tidy text only if every number in it was really heard |
| Saaras | Takes over if Dictate does not answer. Also writes down the voice notes you send to the agent on WhatsApp |
| Mayura | Your own words, put into the language of the letter |
| Bulbul | Reads the letter, the question and the reply aloud, in eleven languages. Also tells the Hindi and English films |
| Content Studio, Dubbing | The "How it works" film in Tamil and Telugu, made with `scripts/dub-film.mjs` |

## What else it does

- **Shows itself in 50 seconds.** Press **Watch the film** on the first screen. It speaks English, Hindi, Tamil or Telugu.
- **Checks the paper you attach:** the right one, your name, the whole page.
- **Warns about fakes:** a letter that asks for a PIN, an OTP or money today.
- **Reminds you** before the last date, and again if nobody answers.
- **Gives the drawer a face.** Taalu (टालू, someone who keeps putting things off) is the drawer. The knob is his nose and the letters are his hair. He looks more worried with every letter and falls asleep when he is empty. His mood follows the number of letters, never how long you were away.
- **Gives a stamp for every letter you deal with.** It shows the kind of office and that day's postmark, and six fill a page of your stamp book. Taalu's own stamp comes only on the day the drawer is empty. There are no points and no streaks, so there is nothing to lose by staying away.
- **Counts what is left.** Say how many letters are still waiting at home and pick a day to be done.
- **Asks if they answered.** If nothing came, a second letter is ready. Every date and number in it comes from the first letter and your reply, and no model writes it.
- **Marks the end.** When the drawer is empty you can make a card with only the number and the date on it.
- **Shows the reply in your language,** so you know what you are sending.
- **Tells you when it leaves something out.** If a sentence with your words does not pass the checks, the app says so and you can add it yourself.
- **Runs as an Android app,** with real notifications and the phone's own share menu.
- **Takes letters from other apps.** In Google Photos, WhatsApp or email, press Share and choose Kal Nahi. This works in the Android app.

<img src="docs/media/taalu.webp" alt="Taalu with seven letters, three, one and none, and the five stamps: health, power, bank, other letters and the empty drawer." width="100%">

## Try it

**On the web.** Open [kal-nahi.vercel.app](https://kal-nahi.vercel.app) and choose **See a sample**. No account needed. The companies, people and numbers in the eight samples are made up.

**On Android.** Download the APK from the [latest release](https://github.com/mrigankad/kal-nahi/releases/latest) and open it. Android asks you to allow the install, because the app is not from the Play Store.

**With Docker.** The whole app in one container:

```bash
docker run -p 3040:3040 -e SARVAM_API_KEY=your-key ghcr.io/mrigankad/kal-nahi
```

**On your computer.** You need Node 22 or newer. The samples open without a key.

```bash
git clone https://github.com/mrigankad/kal-nahi.git
cd kal-nahi
npm install
npm run dev        # http://localhost:3040
```

To read your own letters, add a Sarvam key. [Getting started](GETTING_STARTED.md) shows how, and how to build the Android app and put your own copy online.

## Your data

- Letters and replies are saved in your browser, or inside the Android app. There is no account.
- Photos go to Sarvam to be read and can stay there for 45 days. Voice and text also go to Sarvam. How long they stay depends on the data policy set in the Sarvam workspace.
- Cover anything private before you take the photo. The app reminds you.

## How well it reads

`npm test` checks the date rules, the fact matching, and saved readings of 33 made-up letters against their right answers. They include letters in all eleven languages, six tilted and folded pages with small print, a smudged number, two dates, no date and fakes.

The test letters are made up, and the test photos were made to look like phone photos. It has not been tried on a large set of real letters yet, so check the last date against the paper. The app shows you the line.

## Limits

- It helps you answer a letter. It is not legal advice, and it does not say who is right.
- It reads letters written in all eleven languages. The reply goes out in Hindi when the letter is in Hindi, and in English for all the others.
- The sentences for the nine newer languages were drafted by machine and checked by code. Native readers have not gone through them yet. If a line sounds wrong, [tell us](https://github.com/mrigankad/kal-nahi/issues) or fix it in [`words`](words).
- The public link and the Android app read real letters. Each person can read a few letters a day there, and there is a daily limit for everyone together, so the eight samples stay open even when the limit is reached.

## The agent, on your own computer

The app waits for you to photograph a letter. The agent goes and looks. It reads new mail, works out what each message wants, looks up public facts on the web, and asks you one short question on WhatsApp and on its own page at the same time. Then it shows you the finished reply. Nothing is sent until you say so.

<a href="https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@v0.2.0/docs/media/kal-nahi-agent.mp4"><img src="docs/media/agent-demo.webp" alt="Five practice emails: an advert is put away, a trick gets no reply, an address is looked up on the web, a dentist gets an answer, and an insurer's letter gets a last date" width="560"></a>

[Watch it with sound, 36 seconds](https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@v0.2.0/docs/media/kal-nahi-agent.mp4).

It is not on the public link, because it opens a mailbox. Try it with five made-up emails: [agent/README.md](agent/README.md). The practice mailbox has been tested from start to end. A real mailbox and a real WhatsApp number have not been tested yet.

## More

| | |
|---|---|
| [Getting started](GETTING_STARTED.md) | Set it up, add a key, build the Android app, put it online |
| [Contributing](CONTRIBUTING.md) | Where things are, the safety rules, how to add a test letter |

The logo: the first letter, क, is an envelope, and its flap is a tick. A letter that has been answered.
