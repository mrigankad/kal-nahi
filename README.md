<div align="center">

<img src="public/brand/kal-nahi-hindi.svg" alt="कल नहीं" height="84">

### Answer the letter you keep putting off, today

Take a photo of an official letter. Kal Nahi shows what it wants and by when,<br>asks you one question in Hindi or English, and gives you a reply ready to send.

**[Open the app](https://kal-nahi.vercel.app)** &nbsp;&nbsp;·&nbsp;&nbsp; **[Watch the film](https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@main/docs/media/kal-nahi-film.mp4)** &nbsp;&nbsp;·&nbsp;&nbsp; **[Run it yourself](GETTING_STARTED.md)**

<a href="https://cdn.jsdelivr.net/gh/mrigankad/kal-nahi@main/docs/media/kal-nahi-film.mp4"><img src="docs/media/hero.webp" alt="Letters pile up in a drawer, the days run out, and then Kal Nahi reads one, matches every fact and writes the reply. Click to watch the 72 second film with sound." width="100%"></a>

<sub>Click for the full film, 72 seconds, with sound</sub>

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
| Document AI, Extract | The facts in the letter, and where each one is on the page |
| Document AI, Parse | A second reading to check the first. Also reads the paper you attach |
| Sarvam 105B | The simple explanation, and one sentence with what you added |
| Prism | Kind of letter, warning signs, your yes or no, and whether each sentence is true |
| Saaras | Your spoken answer |
| Mayura | Your own words in the other language |
| Bulbul | Reads the letter, the question and the reply aloud |

## What else it does

- **Checks the paper you attach:** the right one, your name, the whole page.
- **Warns about fakes:** a letter that asks for a PIN, an OTP or money today.
- **Reminds you** before the last date, and again if nobody answers.
- **Shows the reply in your language,** so you know what you are sending.
- **Runs as an Android app,** with real notifications and the phone's own share menu.

## Try it

**On the web.** Open [kal-nahi.vercel.app](https://kal-nahi.vercel.app) and choose **See a sample**. No account needed. The companies, people and numbers in the seven samples are made up.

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

`npm test` checks the date rules, the fact matching, and saved readings of 16 made-up letters against their right answers. They include Hindi letters, a smudged number, two dates, no date and fakes.

The test letters are made up, and the test photos were made to look like phone photos. It has not been tried on a large set of real letters yet, so check the last date against the paper. The app shows you the line.

## Limits

- It helps you answer a letter. It is not legal advice, and it does not say who is right.
- Hindi and English only for now.
- The public link reads a small number of new letters a day, because every reading costs money. The samples stay open.

## More

| | |
|---|---|
| [Getting started](GETTING_STARTED.md) | Set it up, add a key, build the Android app, put it online |
| [Contributing](CONTRIBUTING.md) | Where things are, the safety rules, how to add a test letter |

The logo: the first letter, क, is an envelope, and its flap is a tick. A letter that has been answered.
