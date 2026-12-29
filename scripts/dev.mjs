import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const processes = [
  spawn(npmCmd, ['run', 'dev:server'], { stdio: 'inherit', shell: isWindows }),
  spawn(npmCmd, ['run', 'dev:client'], { stdio: 'inherit', shell: isWindows }),
];

function shutdown() {
  for (const child of processes) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

for (const child of processes) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown();
    }
  });
}
