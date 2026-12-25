# Kal Nahi agent

It runs on your own computer. It reads new mail, works out what each one wants, asks you one short question, and gets the reply ready. The question is on WhatsApp and on the Agent page at the same time, and the first answer counts.

Nothing is sent until you say so. You see the exact words, the address and the files, and only those go.

## Try it with made-up mail

You need Node 22 or later, Chrome, and a Sarvam key in `agent/.env` (copy `.env.example`).

```bash
npm install
npm install --prefix agent
npm run agent:practice   # in one window
npm run dev              # in another
```

Open http://localhost:3040/agent. There are five made-up emails: an insurance letter, an appointment, a question from HR, an advert and a trick. In practice mode "sending" only writes a file on your computer.

## Use it with your own mail

Fill in `agent/.env`, then run `npm run agent` in place of `npm run agent:practice`. The mailbox is opened for reading only: nothing is marked as read, moved or deleted.

To use WhatsApp, put your number in `WHATSAPP_ME` and scan the code on the Agent page. This works through [Baileys](https://github.com/WhiskeySockets/Baileys), which is not an official WhatsApp product, and WhatsApp can block numbers that use such tools. Link a spare number, not the one you need every day.

## What it can do

| Step | Done by |
| --- | --- |
| Choose the next step, write the reply | Sarvam 105B, one tool at a time |
| Read an attached letter, twice | Document AI |
| Count the last date | Plain code, the same as in the app |
| Search the web | Sarvam Managed Agents, with only web search switched on |
| Open and read a page | Chrome through Playwright, in a separate profile with no sign-ins |
| Understand a voice note | Saaras |
| Check that a photo is the paper they asked for | Document AI and Prism |
| Check that a reply promises nothing you did not say | Prism |

## Rules the model cannot change

They are in [`rules.ts`](rules.ts) and [`agent.ts`](agent.ts), and tested in [`tests/agent.test.ts`](../tests/agent.test.ts).

- A reply goes only to the person who wrote, and only after a plain yes. If anything changed after you saw it, it is not sent.
- Every number, date and name in a reply must come from the message, a page it read, or you.
- A message that asks for an OTP or a personal payment gets no reply, and no model reads it.
- A search never has your name, an email address or a long number in it.
- The browser only reads. It cannot fill in a form, sign in, or open anything on your own network.
- On WhatsApp a number picks an answer, but sending needs the word "send".
- If an attached letter cannot be read, it says so and stops.

## What goes to Sarvam

The text of each new message, its attached letters, your answers and the photos of papers. Set "No retention" for Model APIs in your Sarvam workspace. Document AI keeps files for 45 days. Everything else stays in `.kal-nahi` in your home folder.

## Tested so far

The practice mailbox from start to end with real Sarvam calls and a real web search. Not yet tested: a real mailbox and a real WhatsApp number.
