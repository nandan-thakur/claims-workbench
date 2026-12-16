import { spawn } from 'node:child_process';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';

function spawnNpm(scriptName) {
  if (isWin) {
    return spawn('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', 'run', scriptName], {
      cwd: rootDir,
      stdio: 'inherit',
    });
  }
  return spawn('npm', ['run', scriptName], {
    cwd: rootDir,
    stdio: 'inherit',
  });
}

const procs = [spawnNpm('backend:dev'), spawnNpm('frontend:dev')];

function shutdown(signal) {
  for (const p of procs) {
    if (!p.killed) {
      p.kill(signal);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const p of procs) {
  p.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown('SIGTERM');
    }
  });
}
