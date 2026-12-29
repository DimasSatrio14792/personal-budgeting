import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const procs = [];

function startProcess(name, cmd, args) {
  const child = spawn(cmd, args, {
    stdio: 'inherit',
    shell: isWin,
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] keluar dengan kode ${code}`);
    }
  });
  procs.push(child);
  return child;
}

startProcess('API', 'node', ['--watch', 'server/index.js']);
startProcess('VITE', 'npx', ['vite', '--port', '5175']);

function shutdown() {
  for (const p of procs) {
    try {
      p.kill();
    } catch {
      // ignore
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
