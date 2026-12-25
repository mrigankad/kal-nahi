import type { NextConfig } from 'next';

// `npm run app` builds the screens alone, as plain files that go inside the Android app.
// The API stays on the server, so the Sarvam key is never in the app.
const forApp = process.env.BUILD_FOR === 'app';

const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  ...(forApp
    ? { output: 'export' as const, distDir: 'out-app', pageExtensions: ['tsx'], images: { unoptimized: true } }
    : {
        ...(process.env.BUILD_FOR === 'box' ? { output: 'standalone' as const } : {}),
        // The Android app's own pages live at https://localhost.
        headers: async () => [{ source: '/api/:path*', headers: [
          { key: 'Access-Control-Allow-Origin', value: 'https://localhost' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type' },
          { key: 'Access-Control-Allow-Methods', value: 'POST, OPTIONS' },
        ] }],
      }),
};
export default config;
