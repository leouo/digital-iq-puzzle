import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';
import { cases } from './cases.mjs';

const exec = promisify(execFile);
const suite = process.argv[2] ?? 'smoke';
if (!['smoke', 'full'].includes(suite)) throw new Error(`Unknown suite: ${suite}`);

const smokeCases = ['navigation', 'move', 'rotate', 'flip', 'twoFingers'];
const selected =
  suite === 'smoke'
    ? smokeCases.map((name) => ({ name, rotation: 0, label: name }))
    : [
        ...[...smokeCases, 'returnOutside', 'longPress'].map((name) => ({
          name,
          rotation: 0,
          label: `${name}-portrait`,
        })),
        ...smokeCases.map((name) => ({ name, rotation: 1, label: `${name}-landscape` })),
      ];
const artifactDir = path.resolve('artifacts/e2e/android');
const localURL = 'http://127.0.0.1:4183/digital-iq-puzzle/';
const deviceURL = 'http://10.0.2.2:4183/digital-iq-puzzle/';
mkdirSync(artifactDir, { recursive: true });

function adbBinary() {
  const sdk =
    process.env.ANDROID_HOME ??
    process.env.ANDROID_SDK_ROOT ??
    (process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk')
      : path.join(homedir(), 'Android', 'Sdk'));
  const candidate = path.join(
    sdk,
    'platform-tools',
    process.platform === 'win32' ? 'adb.exe' : 'adb',
  );
  return existsSync(candidate) ? candidate : 'adb';
}

const adb = adbBinary();
let serial = '';

async function device(...args) {
  const { stdout } = await exec(adb, ['-s', serial, ...args], { timeout: 30_000 });
  return stdout.trim();
}

async function waitFor(predicate, label, timeout = 20_000) {
  const start = Date.now();
  let lastError;
  while (Date.now() - start < timeout) {
    try {
      const result = await predicate();
      if (result) return result;
    } catch (error) {
      // O servidor ou o Chrome ainda pode estar iniciando.
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`Timed out waiting for ${label}: ${lastError ?? 'no response'}`);
}

async function dismissChromeFirstRun() {
  await waitFor(
    async () => {
      await device('shell', 'uiautomator', 'dump', '/sdcard/window.xml');
      const hierarchy = await device('shell', 'cat', '/sdcard/window.xml');
      const button = hierarchy.match(
        /resource-id="com\.android\.chrome:id\/signin_fre_dismiss_button"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/,
      );
      if (button) {
        const [, left, top, right, bottom] = button.map(Number);
        await device(
          'shell',
          'input',
          'tap',
          String((left + right) / 2),
          String((top + bottom) / 2),
        );
        console.log('Dismissed Chrome first-run sign-in');
        return true;
      }
      return hierarchy.includes('com.android.chrome:id/url_bar');
    },
    'Chrome startup screen',
    15_000,
  );
}

async function startRecording(name) {
  const remote = `/sdcard/Download/iq-e2e-${name}.mp4`;
  const local = path.join(artifactDir, `${name}.mp4`);
  await device('shell', 'rm', '-f', remote);
  const recording = spawn(
    adb,
    ['-s', serial, 'shell', 'screenrecord', '--bit-rate', '2000000', '--time-limit', '120', remote],
    {
      stdio: 'ignore',
    },
  );
  await new Promise((resolve) => setTimeout(resolve, 500));
  if (recording.exitCode !== null) throw new Error('Android screenrecord exited before the test');
  return async () => {
    try {
      await device('shell', 'pkill', '-2', 'screenrecord');
    } catch {
      // A gravação pode já ter terminado.
    }
    await Promise.race([
      once(recording, 'exit'),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
    await device('pull', remote, local);
    await device('shell', 'rm', '-f', remote);
    if (!existsSync(local)) throw new Error(`Missing video: ${local}`);
    return local;
  };
}

async function run() {
  const { stdout } = await exec(adb, ['devices'], { timeout: 10_000 });
  const connected = stdout
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.match(/^(\S+)\s+device$/)?.[1])
    .filter(Boolean);
  serial = process.env.ANDROID_SERIAL ?? connected[0] ?? '';
  if (!serial || !connected.includes(serial)) {
    throw new Error('Start an Android emulator or set ANDROID_SERIAL to a connected device');
  }

  const preview = spawn(
    process.execPath,
    [
      'node_modules/vite/bin/vite.js',
      'preview',
      '--host',
      '0.0.0.0',
      '--port',
      '4183',
      '--strictPort',
    ],
    {
      stdio: 'ignore',
    },
  );
  let browser;
  let page;
  let forwardPort;
  let originalRotation;
  let originalAutoRotation;
  const results = [];
  try {
    await waitFor(async () => (await fetch(localURL)).ok, 'Vite preview');
    originalRotation = await device('shell', 'settings', 'get', 'system', 'user_rotation');
    originalAutoRotation = await device(
      'shell',
      'settings',
      'get',
      'system',
      'accelerometer_rotation',
    );
    await device('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0');
    const chromePackage = await device('shell', 'pm', 'list', 'packages', 'com.android.chrome');
    if (!chromePackage.includes('package:com.android.chrome')) {
      throw new Error('Chrome is not installed on the emulator; use a Google Play system image');
    }
    const launchResult = await device(
      'shell',
      'am',
      'start',
      '-a',
      'android.intent.action.VIEW',
      '-d',
      deviceURL,
      '-p',
      'com.android.chrome',
      '-ez',
      'skip_first_run_experience',
      'true',
    );
    console.log(`Chrome launch: ${launchResult}`);
    await dismissChromeFirstRun();
    forwardPort = await device('forward', 'tcp:0', 'localabstract:chrome_devtools_remote');
    try {
      browser = await waitFor(
        () => chromium.connectOverCDP(`http://127.0.0.1:${forwardPort}`, { timeout: 2000 }),
        'Chrome DevTools on Android',
        30_000,
      );
    } catch (error) {
      console.error(
        `Chrome process: ${await device('shell', 'pidof', 'com.android.chrome').catch(() => 'not running')}`,
      );
      const activity = await device('shell', 'dumpsys', 'activity', 'top').catch(
        () => 'unavailable',
      );
      console.error(`Chrome activity: ${activity.slice(-4000)}`);
      await device('shell', 'uiautomator', 'dump', '/sdcard/window.xml').catch(() => {});
      const hierarchy = await device('shell', 'cat', '/sdcard/window.xml').catch(
        () => 'unavailable',
      );
      writeFileSync(path.join(artifactDir, 'chrome-startup.xml'), hierarchy);
      console.error(`Chrome UI: ${hierarchy.slice(0, 8000)}`);
      await device('shell', 'screencap', '-p', '/sdcard/chrome-startup.png').catch(() => {});
      await device(
        'pull',
        '/sdcard/chrome-startup.png',
        path.join(artifactDir, 'chrome-startup.png'),
      ).catch(() => {});
      throw error;
    }
    page = await browser.contexts()[0].newPage();
    const cdp = await page.context().newCDPSession(page);

    let rotation = -1;
    for (const { name, rotation: nextRotation, label } of selected) {
      if (rotation !== nextRotation) {
        await device('shell', 'settings', 'put', 'system', 'user_rotation', String(nextRotation));
        await new Promise((resolve) => setTimeout(resolve, 1200));
        rotation = nextRotation;
      }
      await page.goto(deviceURL);
      await page.evaluate(() => {
        localStorage.clear();
        // Sem o tutorial da primeira abertura por cima do jogo.
        localStorage.setItem(
          'iq-puzzle:onboarding',
          JSON.stringify({ version: 1, data: { seenRevision: 1 } }),
        );
      });
      await page.reload();
      await page.locator('.tray .piece').first().waitFor();
      await new Promise((resolve) => setTimeout(resolve, 300));
      const stopRecording = await startRecording(label);
      const startedAt = Date.now();
      let failure;
      try {
        await cases[name](page, cdp);
      } catch (error) {
        failure = error;
        await page
          .screenshot({ path: path.join(artifactDir, `${label}-failure.png`) })
          .catch(() => {});
      }
      const video = await stopRecording();
      const result = { name: label, passed: !failure, durationMs: Date.now() - startedAt, video };
      if (failure) result.error = String(failure.stack ?? failure);
      results.push(result);
      console.log(`${result.passed ? 'PASS' : 'FAIL'} ${name}: ${video}`);
      if (failure) console.error(result.error);
    }
  } finally {
    writeFileSync(
      path.join(artifactDir, 'results.json'),
      JSON.stringify({ suite, serial, results }, null, 2),
    );
    await page?.close().catch(() => {});
    await browser?.close().catch(() => {});
    if (forwardPort) await device('forward', '--remove', `tcp:${forwardPort}`).catch(() => {});
    if (originalRotation)
      await device('shell', 'settings', 'put', 'system', 'user_rotation', originalRotation).catch(
        () => {},
      );
    if (originalAutoRotation)
      await device(
        'shell',
        'settings',
        'put',
        'system',
        'accelerometer_rotation',
        originalAutoRotation,
      ).catch(() => {});
    preview.kill();
  }
  if (results.some((result) => !result.passed)) process.exitCode = 1;
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
