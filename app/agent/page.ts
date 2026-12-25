import { notFound } from 'next/navigation';
import { createElement } from 'react';
import { agentUrl } from '@/lib/local';
import { AgentScreen } from '../ui/agent';

// This is a .ts file on purpose: the Android build takes only .tsx pages, and this one belongs on a computer.
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Kal Nahi agent' };

export default function Page() {
  if (!agentUrl()) notFound();
  return createElement(AgentScreen);
}
