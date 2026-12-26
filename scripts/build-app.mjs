// Builds the screens and puts them in the Android project.
//   npm run app -- https://your-server.example     (or http://localhost:3040 with `adb reverse` while testing)
import { execSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';

const server = (process.argv[2] ?? '').replace(/\/$/, '');
if (!/^https:\/\/|^http:\/\/localhost(:\d+)?$/.test(server)) {
  console.error('Give the address of the Kal Nahi server, for example: npm run app -- http://localhost:3040');
  process.exit(1);
}
const run = (cmd, env = {}) => execSync(cmd, { stdio: 'inherit', env: { ...process.env, ...env } });
run('npx next build', { BUILD_FOR: 'app', NEXT_PUBLIC_API: server });
rmSync('out-app/film', { recursive: true, force: true }); // The films are played from the server.
if (!existsSync('android')) run('npx cap add android');
run('npx cap sync android');
