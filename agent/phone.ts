import { fullDate } from '../lib/dates';
import type { Agent } from './agent';
import type { Store } from './store';
import type { Ask, File, Task } from './types';

export type Incoming = { text: string; at: number; file?: File; voice?: boolean };
type Say = (text: string) => Promise<void>;

const waiting = (s: Store) => s.tasks.filter((t) => t.state === 'waiting' && t.ask).sort((a, b) => a.ask!.at.localeCompare(b.ask!.at));

export function wording(t: Task, a: Ask): string {
  const head = `*${t.item.from.name}*${t.item.subject ? `: ${t.item.subject}` : ''}${t.due ? `\nLast date: ${fullDate(t.due, 'en')}` : ''}`;
  if (a.kind === 'approve') return `${head}\n\nThis is my reply:\n\n${a.text}${t.draft?.files.length ? `\n\nAttached: ${t.draft.files.map((f) => f.name).join(', ')}` : ''}\n\nType *send* to send it, *stop* to leave it, or tell me what to change.`;
  if (a.kind === 'paper') return `${head}\n\nThey want your ${a.text}. Send me a photo of it here, or say you do not have it.`;
  return `${head}\n\n${a.text}${a.options.length ? `\n\n${a.options.map((o, i) => `${i + 1}. ${o}`).join('\n')}\n\nReply with a number, or in your own words.` : ''}`;
}

/** The WhatsApp side. One question at a time, oldest first, and the same question is open in the app. */
export class Phone {
  private shown: { ask: string; at: number } | null = null;
  private line: Promise<void> = Promise.resolve();
  constructor(private agent: Agent, private store: Store, private say: Say, private now = () => Date.now()) {}

  /** Runs after every change. Things happen one after another, so messages never cross. */
  update = () => { this.line = this.line.then(() => this.show()).catch((e) => console.error('[whatsapp]', e instanceof Error ? e.message : e)); return this.line; };

  private async show() {
    const open = waiting(this.store);
    if (this.shown && open.some((t) => t.ask!.id === this.shown!.ask)) return;
    if (this.shown) {
      const old = this.shown.ask; this.shown = null;
      if (this.store.tasks.some((t) => t.answers.at(-1)?.via === 'app' || t.steps.at(-1)?.text.endsWith('in the app')) && old !== this.answered) await this.say('Done in the app, so nothing to do here.');
    }
    const t = open[0];
    if (!t) return;
    await this.say(wording(t, t.ask!));
    this.shown = { ask: t.ask!.id, at: this.now() };
  }
  private answered = '';

  hear(m: Incoming) {
    this.line = this.line.then(async () => {
      if (!this.shown) { const n = waiting(this.store).length; await this.say(n ? 'One moment.' : 'Nothing is waiting for you right now.'); return this.show(); }
      const ask = waiting(this.store).find((t) => t.ask!.id === this.shown!.ask)?.ask;
      // Typed before this question was on the screen, so it was meant for the one before.
      if (!ask || m.at < this.shown.at) { this.shown = null; return this.show(); }
      if (ask.kind === 'approve' && /^\s*[\d.)]+\s*$/.test(m.text)) return this.say('Please type *send*, *stop*, or what to change.');
      if (m.voice) await this.say(`I heard: "${m.text}"`);
      this.answered = ask.id;
      await this.say(await this.agent.answer(ask.id, { text: m.text, via: 'whatsapp', at: new Date(m.at).toISOString(), file: m.file }));
      await this.show();
    }).catch((e) => console.error('[whatsapp]', e instanceof Error ? e.message : e));
    return this.line;
  }
}
