import type { Sign } from '../lib/types';

export type File = { name: string; type: string; path: string };
/** One email or one message from somebody else. */
export type Item = { id: string; source: 'mail' | 'message'; from: { name: string; address: string }; subject: string; text: string; at: string; files: File[]; thread?: string };

export type Via = 'app' | 'whatsapp';
export type Heard = { text: string; via: Via; at: string; file?: File };
/** One thing the owner is asked. The same question is open in every place, and the first answer counts. */
export type Ask = { id: string; kind: 'choose' | 'paper' | 'approve'; text: string; options: string[]; at: string };
export type Draft = { to: string; subject: string; body: string; files: File[] };

export type State = 'new' | 'working' | 'waiting' | 'later' | 'sent' | 'done' | 'stopped' | 'failed';
export type Step = { at: string; what: 'read' | 'letter' | 'date' | 'search' | 'page' | 'ask' | 'answer' | 'draft' | 'blocked' | 'sent' | 'later' | 'done' | 'trouble'; text: string };
export type Msg = { role: 'system' | 'user' | 'assistant' | 'tool'; content: string; tool_calls?: Call[]; tool_call_id?: string };
export type Call = { id: string; type: 'function'; function: { name: string; arguments: string } };

export type Task = {
  id: string; item: Item; state: State; signs: Sign[]; due?: string; ask?: Ask; draft?: Draft; answers: Heard[];
  /** Text the agent has read for this task. A reply may only use facts found here or said by the owner. */
  known: string[]; pages: { title: string; url: string }[]; steps: Step[]; chat: Msg[]; remindOn?: string; updatedAt: string;
};

export interface Mailbox { name: string; fresh(): Promise<Item[]>; send(item: Item, draft: Draft): Promise<void>; close?(): Promise<void> }
export interface Web { search(query: string): Promise<{ title: string; url: string; text: string }[]>; open(url: string): Promise<{ title: string; text: string }>; close(): Promise<void> }
