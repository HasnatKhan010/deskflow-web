// Runs the API (port 4000) and the Next.js dev server (port 3000) together.
import { spawn } from 'node:child_process';

for (const dir of ['backend', 'frontend']) {
  const child = spawn('npm', ['run', 'dev', '--prefix', dir], { stdio: 'inherit', shell: true });
  child.on('exit', (code) => process.exit(code ?? 0));
}
