const packager = require('electron-packager');
const electronInstaller = require('electron-winstaller');
const path = require('path');
const fs = require('fs');

async function build() {
  console.log('Building Electron app with electron-packager...');
  try {
    const appPaths = await packager({
      dir: '.',
      out: 'release',
      name: 'HomeMallAdmin',
      platform: 'win32',
      arch: 'x64',
      overwrite: true,
      asar: true,
      ignore: (filePath) => {
        if (!filePath) return false;
        // Ignore development files to keep size small
        const ignoredPaths = [
          '/node_modules', // Note: electron-packager keeps production dependencies if you use pruning, but since we didn't specify prune explicitly, let's let it handle it. Actually electron-packager automatically prunes node_modules to only include production deps. So we shouldn't completely ignore it.
          '/src',
          '/.git',
        ];
        // But we DO want to ignore src and .git
        if (filePath.startsWith('/src') || filePath.startsWith('/.git')) return true;
        return false;
      }
    });

    console.log(`Electron app bundles created at: ${appPaths.join(', ')}`);
    const appPath = appPaths[0];

    console.log('Creating Windows installer with electron-winstaller...');
    await electronInstaller.createWindowsInstaller({
      appDirectory: appPath,
      outputDirectory: path.join(__dirname, 'release', 'installer'),
      authors: 'HomeMall',
      exe: 'HomeMallAdmin.exe',
      setupExe: 'HomeMallAdminSetup.exe',
      noMsi: true,
    });
    
    console.log('Installer created successfully! Look inside release/installer/');
  } catch (err) {
    console.error('Error during build:', err);
  }
}

build();
