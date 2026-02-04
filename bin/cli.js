#!/usr/bin/env node

/**
 * npm-jar-wrapper-maker CLI
 *
 * Generate NPM wrapper projects for Java JARs.
 */

const fs = require('node:fs');
const path = require('node:path');
const { generateWrapper, validateConfig, defaults } = require('../lib/generator');

const USAGE = `
npm-jar-wrapper-maker - Create NPM wrappers for Java JARs

USAGE:
  npm-jar-wrapper-maker [options]
  npm-jar-wrapper-maker --config <config-file>
  npm-jar-wrapper-maker --init

OPTIONS:
  --config, -c <file>     Path to configuration JSON file
  --output, -o <dir>      Output directory (default: ./npm-wrapper)
  --init                  Create a sample configuration file
  --help, -h              Show this help message
  --version, -v           Show version

INLINE OPTIONS (alternative to config file):
  --package-name <name>   NPM package name (e.g., @org/my-cli)
  --cli-name <name>       CLI command name (e.g., my-cli)
  --jar-file-name <name>  JAR file name (e.g., my-app.jar)
  --java-version <ver>    Target Java version (default: 17)
  --description <desc>    Package description
  --version-number <ver>  Package version (default: 1.0.0)
  --author <author>       Package author
  --license <license>     Package license (default: Apache-2.0)
  --enable-postinstall    Enable postinstall script
  --enable-native-access  Enable Java native access

EXAMPLES:
  # Initialize a config file
  npm-jar-wrapper-maker --init

  # Generate from config file
  npm-jar-wrapper-maker --config wrapper-config.json

  # Generate with inline options
  npm-jar-wrapper-maker \\
    --package-name @myorg/my-tool \\
    --cli-name my-tool \\
    --jar-file-name my-tool.jar \\
    --output ./my-tool-npm

  # Generate from config with custom output
  npm-jar-wrapper-maker -c config.json -o ./dist/npm-package
`;

const SAMPLE_CONFIG = {
  packageName: '@myorg/my-java-cli',
  version: '1.0.0',
  description: 'My Java CLI tool distributed via NPM',
  author: 'Your Name',
  license: 'Apache-2.0',
  cliName: 'my-java-cli',
  jarFileName: 'my-java-cli.jar',
  targetJavaVersion: 17,
  javaOpts: [],
  enableNativeAccess: false,
  enablePostinstall: false,
  postinstallCommand: '',
  configDirName: 'my-java-cli',
  repository: {
    type: 'git',
    url: 'https://github.com/myorg/my-java-cli.git',
  },
  homepage: 'https://github.com/myorg/my-java-cli',
  bugs: {
    url: 'https://github.com/myorg/my-java-cli/issues',
  },
  keywords: ['cli', 'tool'],
};

/**
 * Parse command line arguments
 */
function parseArgs(args) {
  const parsed = {
    config: null,
    output: './npm-wrapper',
    init: false,
    help: false,
    version: false,
    // Inline options
    packageName: null,
    cliName: null,
    jarFileName: null,
    targetJavaVersion: null,
    description: null,
    versionNumber: null,
    author: null,
    license: null,
    enablePostinstall: false,
    enableNativeAccess: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const next = args[i + 1];

    switch (arg) {
      case '--config':
      case '-c':
        parsed.config = next;
        i++;
        break;
      case '--output':
      case '-o':
        parsed.output = next;
        i++;
        break;
      case '--init':
        parsed.init = true;
        break;
      case '--help':
      case '-h':
        parsed.help = true;
        break;
      case '--version':
      case '-v':
        parsed.version = true;
        break;
      case '--package-name':
        parsed.packageName = next;
        i++;
        break;
      case '--cli-name':
        parsed.cliName = next;
        i++;
        break;
      case '--jar-file-name':
        parsed.jarFileName = next;
        i++;
        break;
      case '--java-version':
        parsed.targetJavaVersion = parseInt(next, 10);
        i++;
        break;
      case '--description':
        parsed.description = next;
        i++;
        break;
      case '--version-number':
        parsed.versionNumber = next;
        i++;
        break;
      case '--author':
        parsed.author = next;
        i++;
        break;
      case '--license':
        parsed.license = next;
        i++;
        break;
      case '--enable-postinstall':
        parsed.enablePostinstall = true;
        break;
      case '--enable-native-access':
        parsed.enableNativeAccess = true;
        break;
      default:
        if (arg.startsWith('-')) {
          console.error(`Unknown option: ${arg}`);
          process.exit(1);
        }
    }
  }

  return parsed;
}

/**
 * Build config from parsed arguments
 */
function buildConfigFromArgs(parsed) {
  const config = {};

  if (parsed.packageName) config.packageName = parsed.packageName;
  if (parsed.cliName) config.cliName = parsed.cliName;
  if (parsed.jarFileName) config.jarFileName = parsed.jarFileName;
  if (parsed.targetJavaVersion) config.targetJavaVersion = parsed.targetJavaVersion;
  if (parsed.description) config.description = parsed.description;
  if (parsed.versionNumber) config.version = parsed.versionNumber;
  if (parsed.author) config.author = parsed.author;
  if (parsed.license) config.license = parsed.license;
  if (parsed.enablePostinstall) config.enablePostinstall = true;
  if (parsed.enableNativeAccess) config.enableNativeAccess = true;

  return config;
}

/**
 * Main entry point
 */
function main() {
  const args = parseArgs(process.argv.slice(2));

  // Show help
  if (args.help) {
    console.log(USAGE);
    process.exit(0);
  }

  // Show version
  if (args.version) {
    const pkg = require('../package.json');
    console.log(pkg.version);
    process.exit(0);
  }

  // Initialize config file
  if (args.init) {
    const configPath = 'wrapper-config.json';
    if (fs.existsSync(configPath)) {
      console.error(`Error: ${configPath} already exists`);
      process.exit(1);
    }
    fs.writeFileSync(configPath, JSON.stringify(SAMPLE_CONFIG, null, 2) + '\n');
    console.log(`Created ${configPath}`);
    console.log('\nEdit the file and then run:');
    console.log('  npm-jar-wrapper-maker --config wrapper-config.json');
    process.exit(0);
  }

  // Load config
  let config;
  if (args.config) {
    // Load from config file
    const configPath = path.resolve(args.config);
    if (!fs.existsSync(configPath)) {
      console.error(`Error: Config file not found: ${configPath}`);
      process.exit(1);
    }
    try {
      const configContent = fs.readFileSync(configPath, 'utf-8');
      config = JSON.parse(configContent);
    } catch (e) {
      console.error(`Error parsing config file: ${e.message}`);
      process.exit(1);
    }
  } else if (args.packageName && args.cliName && args.jarFileName) {
    // Build config from inline options
    config = buildConfigFromArgs(args);
  } else {
    console.error('Error: Either --config or inline options (--package-name, --cli-name, --jar-file-name) are required');
    console.log('\nRun with --help for usage information');
    process.exit(1);
  }

  // Validate config
  const validation = validateConfig(config);
  if (!validation.valid) {
    console.error('Configuration errors:');
    for (const error of validation.errors) {
      console.error(`  - ${error}`);
    }
    process.exit(1);
  }

  // Generate wrapper
  const outputDir = path.resolve(args.output);
  console.log(`Generating NPM wrapper in: ${outputDir}`);

  try {
    const result = generateWrapper(config, outputDir);
    console.log('\nGenerated files:');
    for (const file of result.files) {
      console.log(`  - ${path.relative(process.cwd(), file)}`);
    }
    console.log(`\nNext steps:`);
    console.log(`  1. Copy your JAR file to: ${path.relative(process.cwd(), result.jarPlaceholder)}`);
    console.log(`  2. cd ${path.relative(process.cwd(), outputDir)}`);
    console.log(`  3. npm install`);
    console.log(`  4. npm link (for local testing)`);
    console.log(`  5. npm publish (when ready)`);
  } catch (e) {
    console.error(`Error generating wrapper: ${e.message}`);
    process.exit(1);
  }
}

main();
