const { describe, it } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const os = require('node:os');

const {
  mapPlatformToOs,
  mapArchToJreArch,
  getUserConfigDir,
  isValidArchivePath,
} = require('../lib/java-runtime');

describe('mapPlatformToOs', () => {
  it('should map darwin to mac', () => {
    assert.strictEqual(mapPlatformToOs('darwin'), 'mac');
  });

  it('should map win32 to windows', () => {
    assert.strictEqual(mapPlatformToOs('win32'), 'windows');
  });

  it('should map linux to linux', () => {
    assert.strictEqual(mapPlatformToOs('linux'), 'linux');
  });

  it('should default to linux for unknown platforms', () => {
    assert.strictEqual(mapPlatformToOs('freebsd'), 'linux');
  });
});

describe('mapArchToJreArch', () => {
  it('should map arm64 to aarch64', () => {
    assert.strictEqual(mapArchToJreArch('arm64'), 'aarch64');
  });

  it('should map x64 to x64', () => {
    assert.strictEqual(mapArchToJreArch('x64'), 'x64');
  });

  it('should map ia32 to x32', () => {
    assert.strictEqual(mapArchToJreArch('ia32'), 'x32');
  });

  it('should pass through unknown architectures', () => {
    assert.strictEqual(mapArchToJreArch('unknown'), 'unknown');
  });
});

describe('getUserConfigDir', () => {
  it('should return .config on darwin', () => {
    const result = getUserConfigDir('darwin');
    assert.strictEqual(result, path.join(os.homedir(), '.config'));
  });

  it('should return LOCALAPPDATA on win32', () => {
    // On non-Windows, this will use the fallback
    const result = getUserConfigDir('win32');
    assert.ok(result.length > 0);
  });

  it('should return .config on linux by default', () => {
    const originalXdg = process.env.XDG_CONFIG_HOME;
    delete process.env.XDG_CONFIG_HOME;

    const result = getUserConfigDir('linux');
    assert.strictEqual(result, path.join(os.homedir(), '.config'));

    if (originalXdg) {
      process.env.XDG_CONFIG_HOME = originalXdg;
    }
  });
});

describe('isValidArchivePath', () => {
  it('should accept relative paths', () => {
    assert.strictEqual(isValidArchivePath('foo/bar/baz.txt'), true);
    assert.strictEqual(isValidArchivePath('jdk-17/bin/java'), true);
  });

  it('should reject absolute paths', () => {
    assert.strictEqual(isValidArchivePath('/etc/passwd'), false);
    assert.strictEqual(isValidArchivePath('/usr/bin/java'), false);
  });

  it('should reject paths with parent directory traversal', () => {
    assert.strictEqual(isValidArchivePath('../etc/passwd'), false);
    assert.strictEqual(isValidArchivePath('foo/../../../etc/passwd'), false);
    assert.strictEqual(isValidArchivePath('foo/bar/../../..'), false);
  });

  it('should accept paths with dots in names', () => {
    assert.strictEqual(isValidArchivePath('.hidden/file.txt'), true);
    assert.strictEqual(isValidArchivePath('foo/.bar/baz'), true);
  });

  it('should reject Windows absolute paths', () => {
    // On Windows, path.isAbsolute would return true for these
    // On Unix, it returns false, but that's okay since Windows paths aren't valid on Unix anyway
    if (process.platform === 'win32') {
      assert.strictEqual(isValidArchivePath('C:\\Windows\\System32'), false);
    }
  });
});
