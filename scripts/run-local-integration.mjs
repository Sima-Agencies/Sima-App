import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const root = new URL('../', import.meta.url);
const base = process.env.SIMA_TEST_ORIGIN || 'http://127.0.0.1:5178';
const server = process.env.SIMA_TEST_ORIGIN ? null : spawn(process.execPath, ['scripts/run-framework.mjs', 'dev', '--host', '127.0.0.1', '--port', '5178'], {
  cwd: root,
  env: process.env,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
for (const stream of [server?.stdout, server?.stderr]) {
  stream?.on('data', chunk => { serverOutput = (serverOutput + chunk.toString()).slice(-12000); });
}

async function ready() {
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    if (server && server.exitCode !== null) throw Error(`Preview exited early.\n${serverOutput}`);
    try {
      const response = await fetch(base + '/signin-with-chatgpt', { signal: AbortSignal.timeout(3000) });
      if (response.status < 500) return;
    } catch { /* The preview is still starting. */ }
    await delay(1000);
  }
  throw Error(`Preview did not respond at ${base}.\n${serverOutput}`);
}

try {
  await ready();
  for (const test of ['verify-regressions.mjs', 'verify-collaboration.mjs', 'verify-account-recovery.mjs','verify-push.mjs','verify-booking-intake-integration.mjs']) {
    const result = spawnSync(process.execPath, ['--experimental-strip-types', `scripts/${test}`], {
      cwd: root,
      env: process.env,
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exitCode = result.status || 1;
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  server?.kill();
}
