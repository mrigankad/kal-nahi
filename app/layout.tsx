import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/google-sans-flex/index.css';
import '@fontsource-variable/noto-sans-devanagari/index.css';
import '@fontsource-variable/noto-sans-bengali/index.css';
import '@fontsource-variable/noto-sans-gujarati/index.css';
import '@fontsource-variable/noto-sans-kannada/index.css';
import '@fontsource-variable/noto-sans-malayalam/index.css';
import '@fontsource-variable/noto-sans-gurmukhi/index.css';
import '@fontsource-variable/noto-sans-tamil/index.css';
import '@fontsource-variable/noto-sans-telugu/index.css';
import '@fontsource-variable/noto-sans-oriya/index.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kal Nahi: answer the letter today',
  description: 'Photograph the letter you have been avoiding. See what it wants, by when, and get a reply ready to send, in Hindi, English and nine more Indian languages.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="hi"><body>{children}</body></html>;
}
