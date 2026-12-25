# Working on Kal Nahi

## Where things are

| Folder | What is in it |
|---|---|
| `app/ui` | The screens. One file for each step: `photo`, `letter`, `reply`, `paper`, plus `start` for the tour |
| `app/api` | Small server routes. They hold the key and talk to Sarvam |
| `lib` | The rules, without any screen: dates, facts, matching, warning signs, reply |
| `tests` | Checks for the rules, with saved readings of made-up letters |
| `android` | The Android app that wraps the same screens |
| `public/tour` | The short scenes in the tour |

## Rules that keep people safe

These matter more than any feature. Please keep them true.

1. **A date is counted in code.** A model never tells anyone their last date.
2. **Two readings must agree.** If Extract and Parse differ, ask the person.
3. **Not sure means ask.** A smudge, two dates or a very short limit becomes a question.
4. **Every fact in a reply is in the letter or was said by the person.** If a check fails, the sentence is left out.
5. **Nothing is sent for anyone.** The person reads it and sends it.
6. **A warning is not proof.** Say what looks wrong and how to check it.

## Before you send a change

```bash
npm run typecheck
npm test
npm run build
```

Then look at the screen you changed in Hindi, in English and in Tamil, which has the longest words, on a phone 320 px wide and on a laptop.

## Adding a test letter

1. Make a letter with invented names and numbers. Never add a real one.
2. Read it once and save the reading as `tests/fixtures/<number>.json`.
3. Write the right answers for it in `tests/fixtures/expected.json`.
4. Run `npm test`. The tests use the saved readings, so they cost nothing and give the same result every time.

## Words on the screen

Every sentence has a Hindi and an English version, side by side in the code. Write Hindi the way people say it, not the way a form says it. Keep both short.

The other nine languages are in `words`, one file each. The English sentence is the key.

- **A line sounds wrong?** Change it in `words/<language>.json`. This is the most useful help we can get, and you do not need to know any code.
- **You added a sentence?** `node --env-file=.env.local scripts/translate-words.mjs` drafts the missing lines with Sarvam 105B. Read them, then run `node scripts/tidy-words.mjs`.
- `npm test` fails if a language misses a sentence, changes a number or uses the wrong letters.
