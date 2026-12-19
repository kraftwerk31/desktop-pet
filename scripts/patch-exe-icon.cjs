const path = require('node:path');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const projectDir = context.packager.projectDir;
  const rcedit = path.join(projectDir, 'node_modules', 'electron-winstaller', 'vendor', 'rcedit.exe');
  const icon = path.join(projectDir, 'build', 'icon.ico');
  const exe = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  if (!fs.existsSync(rcedit) || !fs.existsSync(icon) || !fs.existsSync(exe)) return;

  // Use pure-ASCII relative paths so legacy Win32 rcedit.exe handles non-ASCII parent folders
  const relExe = path.relative(projectDir, exe);
  const relIcon = path.relative(projectDir, icon);

  execFileSync(rcedit, [
    relExe,
    '--set-icon', relIcon,
    '--set-version-string', 'ProductName', 'Desktop Pet Music',
    '--set-version-string', 'FileDescription', 'Desktop Pet Music',
    '--set-file-version', context.packager.appInfo.version,
    '--set-product-version', context.packager.appInfo.version,
  ], { cwd: projectDir, stdio: 'inherit' });
};
