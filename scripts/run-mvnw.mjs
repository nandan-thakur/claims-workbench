import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve(import.meta.dirname, '..');
const backendDir = path.join(rootDir, 'backend');
const isWin = process.platform === 'win32';
const args = process.argv.slice(2);

function resolveJavaHome() {
  const current = process.env.JAVA_HOME;
  const javaBin = isWin ? 'java.exe' : 'java';
  if (current && existsSync(path.join(current, 'bin', javaBin))) {
    return current;
  }
  if (isWin) {
    const adoptiumDir = 'C:\\Program Files\\Eclipse Adoptium';
    if (existsSync(adoptiumDir)) {
      const jdk25 = readdirSync(adoptiumDir)
        .filter((d) => d.startsWith('jdk-25'))
        .sort()
        .reverse()[0];
      if (jdk25 && existsSync(path.join(adoptiumDir, jdk25, 'bin', 'java.exe'))) {
        return path.join(adoptiumDir, jdk25);
      }
    }
  }
  return current;
}

const env = { ...process.env };
const javaHome = resolveJavaHome();
if (javaHome) {
  env.JAVA_HOME = javaHome;
}

const cmd = isWin ? 'cmd.exe' : './mvnw';
const cmdArgs = isWin ? ['/d', '/s', '/c', 'mvnw.cmd', ...args] : args;

const child = spawn(cmd, cmdArgs, {
  cwd: backendDir,
  env,
  stdio: 'inherit',
});

child.on('exit', (code) => {
  process.exit(code ?? 1);
});
