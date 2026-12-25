import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Task } from './types';

/** Everything stays in one file on this computer. It is written beside the old one first, so a crash never leaves half a file. */
export class Store {
  tasks: Task[] = [];
  private listeners = new Set<() => void>();
  constructor(readonly dir: string) {
    mkdirSync(join(dir, 'files'), { recursive: true });
    try { this.tasks = JSON.parse(readFileSync(join(dir, 'tasks.json'), 'utf8')); } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e; }
  }
  save(t?: Task) {
    if (t) { t.updatedAt = new Date().toISOString(); if (!this.tasks.includes(t)) this.tasks.unshift(t); }
    const f = join(this.dir, 'tasks.json');
    writeFileSync(f + '.new', JSON.stringify(this.tasks, null, 1)); renameSync(f + '.new', f);
    this.listeners.forEach((l) => l());
  }
  has = (id: string) => this.tasks.some((t) => t.id === id);
  get = (id: string) => this.tasks.find((t) => t.id === id);
  watch(l: () => void) { this.listeners.add(l); return () => { this.listeners.delete(l); }; }
}
