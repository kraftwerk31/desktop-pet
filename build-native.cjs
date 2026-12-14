const {execFileSync} = require('node:child_process');
const path = require('node:path');
execFileSync(path.join(process.env.SystemRoot || 'C:\\Windows','Microsoft.NET','Framework64','v4.0.30319','csc.exe'),
  ['/nologo','/platform:x64','/optimize+','/out:AudioBridge.exe','AudioBridge.cs'], {cwd:path.join(__dirname,'native'),stdio:'inherit',windowsHide:true});
