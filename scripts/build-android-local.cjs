/* global __dirname */
const fs = require('node:fs');
const { Buffer } = require('node:buffer');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { createInterface } = require('node:readline');
const { parseArgs } = require('node:util');

const projectRoot = path.resolve(__dirname, '..');
const { values } = parseArgs({
  options: {
    credentials: { type: 'string' },
    keystore: { type: 'string' },
    output: { type: 'string' },
    'reuse-native': { type: 'boolean', default: false },
  },
});

function advanceAndroidReleaseVersion(logDirectory) {
  const appConfig = path.join(projectRoot, 'config', 'app.js');
  const source = fs.readFileSync(appConfig, 'utf8');
  const versionField = /^( *version: ['"])(\d+\.\d+\.)(\d+)(['"],)/m;
  const codeField = /^( *versionCode: )(\d+)(,)/m;
  const version = source.match(versionField);
  const code = source.match(codeField);
  if (!version || !code) throw new Error('Expected numeric release versions in config/app.js.');
  const patch = Number(version[3]) + 1;
  const versionCode = Number(code[2]) + 1;
  if (!Number.isSafeInteger(patch) || versionCode > 2_100_000_000) {
    throw new Error('Release version exceeds the supported range in config/app.js.');
  }
  const nextVersion = `${version[2]}${patch}`;
  const nextSource = source
    .replace(
      versionField,
      (_, prefix, _majorMinor, _patch, suffix) => `${prefix}${nextVersion}${suffix}`,
    )
    .replace(codeField, (_, prefix, _code, suffix) => `${prefix}${versionCode}${suffix}`);
  const nextConfig = path.join(logDirectory, 'app.js.next');
  fs.writeFileSync(nextConfig, nextSource);
  fs.renameSync(nextConfig, appConfig);
  return { version: nextVersion, versionCode };
}

async function main() {
  if (!values.output) {
    throw new Error('Required option: --output <aab>.');
  }
  const credentialsPath = path.resolve(
    values.credentials ?? path.join(projectRoot, 'credentials.json'),
  );
  const credentials = fs.readFileSync(credentialsPath, 'utf8');
  let signing;
  if (path.extname(credentialsPath).toLowerCase() === '.json') {
    try {
      signing = JSON.parse(credentials).android?.keystore;
    } catch {
      throw new Error('Android credentials file must contain valid JSON.');
    }
    for (const key of ['keystorePath', 'keystorePassword', 'keyAlias', 'keyPassword']) {
      if (typeof signing?.[key] !== 'string' || !signing[key]) {
        throw new Error(`Missing Android credential field: ${key}.`);
      }
    }
  } else {
    if (!values.keystore) throw new Error('Markdown credentials require --keystore <jks>.');
    function field(label) {
      const prefix = `- ${label}:`;
      const line = credentials.split(/\r?\n/).find((entry) => entry.trimStart().startsWith(prefix));
      const value = line
        ?.slice(line.indexOf(':') + 1)
        .trim()
        .replace(/^`(.*)`$/, '$1');
      if (!value) throw new Error(`Missing credential field: ${label}.`);
      return value;
    }
    signing = {
      keystorePassword: field('Android upload keystore password'),
      keyAlias: field('Android key alias'),
      keyPassword: field('Android key password'),
    };
  }
  const keystore = values.keystore
    ? path.resolve(values.keystore)
    : path.resolve(projectRoot, signing.keystorePath);
  if (!fs.statSync(keystore).isFile()) throw new Error('Keystore is not a file.');
  const output = path.resolve(values.output);
  if (path.extname(output) !== '.aab') throw new Error('Output must be an .aab file.');
  if (fs.existsSync(output)) throw new Error('Output already exists; select a new artifact path.');

  const expoRequire = createRequire(require.resolve('expo/package.json'));
  const localEnv = expoRequire('@expo/env').parseProjectEnv(projectRoot, {
    mode: 'production',
    silent: true,
  }).env;
  const env = {
    ...localEnv,
    ...process.env,
    APP_VARIANT: 'production',
    NODE_ENV: 'production',
    LOCAL_ANDROID_RELEASE: '1',
    LOCAL_ANDROID_KEYSTORE_PATH: keystore,
    LOCAL_ANDROID_KEYSTORE_PASSWORD: signing.keystorePassword,
    LOCAL_ANDROID_KEY_ALIAS: signing.keyAlias,
    LOCAL_ANDROID_KEY_PASSWORD: signing.keyPassword,
  };
  const javaHome = env.JAVA_HOME;
  if (!javaHome) throw new Error('Set JAVA_HOME to the installed Android-compatible JDK.');
  const bin = (name) =>
    path.join(javaHome, 'bin', process.platform === 'win32' ? `${name}.exe` : name);
  const secrets = [env.LOCAL_ANDROID_KEYSTORE_PASSWORD, env.LOCAL_ANDROID_KEY_PASSWORD];
  const redact = (value) =>
    secrets.reduce((text, secret) => text.replaceAll(secret, '[redacted]'), value);
  const signingCheck = spawnSync(
    bin('keytool'),
    [
      '-list',
      '-keystore',
      keystore,
      '-alias',
      env.LOCAL_ANDROID_KEY_ALIAS,
      '-storepass:env',
      'LOCAL_ANDROID_KEYSTORE_PASSWORD',
    ],
    { env, encoding: 'utf8' },
  );
  if (signingCheck.status !== 0) throw new Error('Unable to open the supplied keystore and alias.');
  console.log('Signing keystore and alias verified.');

  function certificate(args) {
    const result = spawnSync(bin('keytool'), args, { env, encoding: 'utf8' });
    const encoded = result.stdout?.match(
      /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/,
    )?.[1];
    if (result.status !== 0 || !encoded) throw new Error('Unable to read signing certificate.');
    return Buffer.from(encoded.replace(/\s/g, ''), 'base64');
  }
  const uploadCertificate = certificate([
    '-exportcert',
    '-rfc',
    '-keystore',
    keystore,
    '-alias',
    env.LOCAL_ANDROID_KEY_ALIAS,
    '-storepass:env',
    'LOCAL_ANDROID_KEYSTORE_PASSWORD',
  ]);

  const logDirectory = path.join(projectRoot, '.expo', 'local-release');
  fs.mkdirSync(logDirectory, { recursive: true });
  const lock = path.join(logDirectory, 'build.lock');
  try {
    fs.closeSync(fs.openSync(lock, 'wx'));
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Local Android build lock exists: ' + lock);
    throw error;
  }
  const log = fs.createWriteStream(path.join(logDirectory, 'build.log'));
  async function run(command, args, cwd = projectRoot) {
    await new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        cwd,
        env,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      for (const stream of [child.stdout, child.stderr]) {
        const lines = createInterface({ input: stream });
        lines.on('line', (line) => {
          const safe = redact(line);
          log.write(`${safe}\n`);
          console.log(safe);
        });
      }
      child.on('error', reject);
      child.on('close', (code) =>
        code === 0 ? resolve() : reject(new Error(`Build step exited with code ${code}.`)),
      );
    });
  }
  let buildDrive;
  try {
    if (process.platform === 'win32') {
      for (const letter of 'ZYXWVUTSRQPONMLKJIHGFED') {
        const drive = `${letter}:`;
        if (fs.existsSync(`${drive}\\`)) continue;
        const linked = spawnSync('subst.exe', [drive, projectRoot], {
          encoding: 'utf8',
          windowsHide: true,
        });
        if (linked.status === 0) {
          buildDrive = drive;
          break;
        }
      }
      if (!buildDrive)
        throw new Error('No free virtual drive is available for the short C++ build path.');
      env.LOCAL_ANDROID_CXX_DIRECTORY = path.win32.join(`${buildDrive}\\`, '.expo', 'cx');
      console.log(`Using ${buildDrive} for the local C++ build path.`);
    }
    const expoPackage = require.resolve('expo/package.json');
    const cli = path.resolve(path.dirname(expoPackage), require(expoPackage).bin.expo);
    const { version, versionCode } = advanceAndroidReleaseVersion(logDirectory);
    const release = `Android release ${version} (${versionCode})`;
    log.write(`${release}\n`);
    console.log(release);
    const prebuildArgs = [cli, 'prebuild', '--platform', 'android', '--no-install'];
    if (values['reuse-native']) prebuildArgs.push('--no-clean');
    await run(process.execPath, prebuildArgs);
    const androidRoot = path.join(projectRoot, 'android');
    const gradleArgs = [
      // Environment values are inlined by Metro and are not tracked by Gradle's cache.
      ':app:createBundleReleaseJsAndAssets',
      '--rerun',
      ':app:bundleRelease',
      '--no-daemon',
      '--max-workers=1',
      '--no-parallel',
      '--console=plain',
    ];
    if (process.platform === 'win32') {
      await run(
        process.env.ComSpec || 'cmd.exe',
        ['/d', '/c', 'gradlew.bat', ...gradleArgs],
        androidRoot,
      );
    } else {
      await run(path.join(androidRoot, 'gradlew'), gradleArgs, androidRoot);
    }
    const bundle = path.join(
      androidRoot,
      'app',
      'build',
      'outputs',
      'bundle',
      'release',
      'app-release.aab',
    );
    await run(bin('jarsigner'), ['-verify', bundle]);
    const bundleCertificate = certificate(['-printcert', '-rfc', '-jarfile', bundle]);
    if (!uploadCertificate.equals(bundleCertificate))
      throw new Error('Bundle signing certificate does not match the supplied upload key.');
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.copyFileSync(bundle, output, fs.constants.COPYFILE_EXCL);
    console.log(`Signed Android App Bundle: ${output}`);
  } finally {
    log.end();
    if (buildDrive) {
      const mappings = spawnSync('subst.exe', [], { encoding: 'utf8', windowsHide: true });
      const stillOwned = mappings.stdout?.split(/\r?\n/).some((line) => {
        const [drive, target] = line.split('=>');
        return (
          drive?.trim().startsWith(buildDrive) &&
          target &&
          path.resolve(target.trim()).toLowerCase() === projectRoot.toLowerCase()
        );
      });
      if (stillOwned) spawnSync('subst.exe', [buildDrive, '/d'], { windowsHide: true });
    }
    fs.unlinkSync(lock);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
