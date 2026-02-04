const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const {
  generateWrapper,
  generatePackageJson,
  generateIndexJs,
  generateCliJs,
  validateConfig,
  defaults,
} = require('../lib/generator');

describe('validateConfig', () => {
  it('should pass with valid config', () => {
    const config = {
      packageName: '@myorg/my-cli',
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
    };
    const result = validateConfig(config);
    assert.strictEqual(result.valid, true);
    assert.strictEqual(result.errors.length, 0);
  });

  it('should require packageName', () => {
    const config = {
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
    };
    const result = validateConfig(config);
    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('packageName')));
  });

  it('should require cliName', () => {
    const config = {
      packageName: '@myorg/my-cli',
      jarFileName: 'my-app.jar',
    };
    const result = validateConfig(config);
    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('cliName')));
  });

  it('should require jarFileName', () => {
    const config = {
      packageName: '@myorg/my-cli',
      cliName: 'my-cli',
    };
    const result = validateConfig(config);
    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('jarFileName')));
  });

  it('should reject invalid package names', () => {
    const config = {
      packageName: 'Invalid Package Name',
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
    };
    const result = validateConfig(config);
    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('valid npm package name')));
  });

  it('should reject invalid CLI names', () => {
    const config = {
      packageName: 'my-cli',
      cliName: 'my_cli_with_underscores',
      jarFileName: 'my-app.jar',
    };
    const result = validateConfig(config);
    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('cliName')));
  });

  it('should reject invalid Java version', () => {
    const config = {
      packageName: 'my-cli',
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
      targetJavaVersion: 5,
    };
    const result = validateConfig(config);
    assert.strictEqual(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('targetJavaVersion')));
  });
});

describe('generatePackageJson', () => {
  it('should generate valid package.json', () => {
    const config = {
      packageName: '@myorg/my-cli',
      version: '2.0.0',
      description: 'Test description',
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
      author: 'Test Author',
      license: 'MIT',
    };
    const result = JSON.parse(generatePackageJson(config));

    assert.strictEqual(result.name, '@myorg/my-cli');
    assert.strictEqual(result.version, '2.0.0');
    assert.strictEqual(result.description, 'Test description');
    assert.strictEqual(result.bin['my-cli'], 'index.js');
    assert.ok(result.files.includes('my-app.jar'));
    assert.strictEqual(result.author, 'Test Author');
    assert.strictEqual(result.license, 'MIT');
  });

  it('should include postinstall when enabled', () => {
    const config = {
      packageName: 'my-cli',
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
      enablePostinstall: true,
    };
    const result = JSON.parse(generatePackageJson(config));

    assert.strictEqual(result.scripts.postinstall, 'node ./postinstall.js');
    assert.ok(result.files.includes('postinstall.js'));
  });

  it('should use defaults for optional fields', () => {
    const config = {
      packageName: 'my-cli',
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
    };
    const result = JSON.parse(generatePackageJson(config));

    assert.strictEqual(result.version, '1.0.0');
    assert.strictEqual(result.license, 'Apache-2.0');
  });
});

describe('generateIndexJs', () => {
  it('should generate valid index.js with shebang', () => {
    const config = {
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
      targetJavaVersion: 21,
    };
    const result = generateIndexJs(config);

    assert.ok(result.startsWith('#!/usr/bin/env node'));
    assert.ok(result.includes("const targetJavaVersion = 21"));
    assert.ok(result.includes("'my-app.jar'"));
    assert.ok(result.includes("'my-cli'"));
  });

  it('should use custom config dir name', () => {
    const config = {
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
      configDirName: 'custom-config-dir',
    };
    const result = generateIndexJs(config);

    assert.ok(result.includes("'custom-config-dir'"));
  });

  it('should include javaOpts', () => {
    const config = {
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
      javaOpts: ['-Xmx512m', '-Dfoo=bar'],
    };
    const result = generateIndexJs(config);

    assert.ok(result.includes('-Xmx512m'));
    assert.ok(result.includes('-Dfoo=bar'));
  });

  it('should include enableNativeAccess flag', () => {
    const config = {
      cliName: 'my-cli',
      jarFileName: 'my-app.jar',
      enableNativeAccess: true,
    };
    const result = generateIndexJs(config);

    assert.ok(result.includes('enableNativeAccess: true'));
  });
});

describe('generateCliJs', () => {
  it('should generate valid cli.js', () => {
    const result = generateCliJs();

    assert.ok(result.includes('function runCli'));
    assert.ok(result.includes('function findOrDownloadJava'));
    assert.ok(result.includes('function mapPlatformToOs'));
    assert.ok(result.includes('function mapArchToJreArch'));
    assert.ok(result.includes('function isValidArchivePath'));
    assert.ok(result.includes('module.exports'));
  });

  it('should include Adoptium API URL', () => {
    const result = generateCliJs();
    assert.ok(result.includes('api.adoptium.net'));
  });

  it('should include security check for archive paths', () => {
    const result = generateCliJs();
    assert.ok(result.includes('isValidArchivePath'));
    assert.ok(result.includes("'..'"));
  });
});

describe('generateWrapper', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wrapper-test-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('should generate all required files', () => {
    const config = {
      packageName: 'test-cli',
      cliName: 'test-cli',
      jarFileName: 'test.jar',
    };
    const result = generateWrapper(config, tempDir);

    assert.ok(fs.existsSync(path.join(tempDir, 'package.json')));
    assert.ok(fs.existsSync(path.join(tempDir, 'index.js')));
    assert.ok(fs.existsSync(path.join(tempDir, 'cli.js')));
    assert.ok(fs.existsSync(path.join(tempDir, '.gitignore')));
    assert.ok(fs.existsSync(path.join(tempDir, '.npmignore')));
    assert.ok(fs.existsSync(path.join(tempDir, 'README.md')));
  });

  it('should generate postinstall.js when enabled', () => {
    const config = {
      packageName: 'test-cli',
      cliName: 'test-cli',
      jarFileName: 'test.jar',
      enablePostinstall: true,
    };
    generateWrapper(config, tempDir);

    assert.ok(fs.existsSync(path.join(tempDir, 'postinstall.js')));
  });

  it('should return correct jar placeholder path', () => {
    const config = {
      packageName: 'test-cli',
      cliName: 'test-cli',
      jarFileName: 'my-custom.jar',
    };
    const result = generateWrapper(config, tempDir);

    assert.strictEqual(result.jarPlaceholder, path.join(tempDir, 'my-custom.jar'));
  });

  it('should create nested output directory', () => {
    const nestedDir = path.join(tempDir, 'nested', 'output', 'dir');
    const config = {
      packageName: 'test-cli',
      cliName: 'test-cli',
      jarFileName: 'test.jar',
    };
    generateWrapper(config, nestedDir);

    assert.ok(fs.existsSync(path.join(nestedDir, 'package.json')));
  });
});

describe('defaults', () => {
  it('should have correct default values', () => {
    assert.strictEqual(defaults.targetJavaVersion, 17);
    assert.deepStrictEqual(defaults.javaOpts, []);
    assert.strictEqual(defaults.enableNativeAccess, false);
  });
});
