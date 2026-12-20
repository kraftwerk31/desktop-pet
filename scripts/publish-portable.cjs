const { createReadStream, createWriteStream } = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const { setTimeout: delay } = require('node:timers/promises');

async function replaceArtifact(pendingLink, artifact) {
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(pendingLink, artifact);
      return;
    } catch (error) {
      // Windows scanners can briefly hold the executable after packaging.
      if (attempt === 20 || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) throw error;
      await delay(500);
    }
  }
}

module.exports = async ({ artifactPaths }) => {
  if (process.platform !== 'win32') return [];

  const artifact = artifactPaths.find(file => path.basename(file) === 'Desktop-Pet-Music.exe');
  if (!artifact) return [];

  const config = path.join(__dirname, '..', 'build', 'portable-staging.local');
  let stagingRoot;
  try {
    stagingRoot = (await fs.readFile(config, 'utf8')).trim();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  if (!path.isAbsolute(stagingRoot)) {
    throw new Error('build/portable-staging.local must contain an absolute path on the output volume.');
  }

  const staging = await fs.mkdtemp(path.join(stagingRoot, 'publish-'));
  const stagedExe = path.join(staging, path.basename(artifact));
  const pendingLink = artifact + '.' + path.basename(staging) + '.tmp';
  try {
    // Create a new file so Windows uses the staging directory's inherited permissions.
    await pipeline(createReadStream(artifact), createWriteStream(stagedExe, { flags: 'wx' }));
    await fs.link(stagedExe, pendingLink);
    await replaceArtifact(pendingLink, artifact);
    console.log('Published the portable executable from the local staging directory.');
  } finally {
    await fs.rm(pendingLink, { force: true });
    await fs.rm(stagedExe, { force: true });
    await fs.rmdir(staging);
  }
  return [];
};
