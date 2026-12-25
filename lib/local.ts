import 'server-only';

/** The agent runs on your own computer, so its page and its link exist only there. Never on Vercel, and not in the Android app. */
export const agentUrl = () => (process.env.VERCEL ? null : (process.env.AGENT_URL ?? (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:3041' : null)));
