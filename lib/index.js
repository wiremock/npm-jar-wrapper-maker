/**
 * npm-jar-wrapper-maker
 *
 * Create NPM wrappers for Java JARs with automatic JRE management.
 */

const generator = require('./generator');
const javaRuntime = require('./java-runtime');

module.exports = {
  // Generator functions
  generateWrapper: generator.generateWrapper,
  generatePackageJson: generator.generatePackageJson,
  generateIndexJs: generator.generateIndexJs,
  generateCliJs: generator.generateCliJs,
  generatePostinstallJs: generator.generatePostinstallJs,
  generateGitignore: generator.generateGitignore,
  generateNpmignore: generator.generateNpmignore,
  generateReadme: generator.generateReadme,
  validateConfig: generator.validateConfig,
  defaults: generator.defaults,

  // Java runtime utilities (for advanced use cases)
  javaRuntime: {
    findOrDownloadJava: javaRuntime.findOrDownloadJava,
    runJavaCommand: javaRuntime.runJavaCommand,
    mapPlatformToOs: javaRuntime.mapPlatformToOs,
    mapArchToJreArch: javaRuntime.mapArchToJreArch,
    getUserConfigDir: javaRuntime.getUserConfigDir,
    isValidArchivePath: javaRuntime.isValidArchivePath,
    verifyChecksum: javaRuntime.verifyChecksum,
    checkJavaHome: javaRuntime.checkJavaHome,
    checkSystemJava: javaRuntime.checkSystemJava,
    checkManagedJre: javaRuntime.checkManagedJre,
  },
};
