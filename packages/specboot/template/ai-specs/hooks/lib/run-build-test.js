const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Projects the gate knows how to validate. Every folder that exists (with a package.json)
// is checked; folders that do not exist are skipped.
const PROJECTS = [
  { dir: 'backend', scripts: ['build', 'test'] },
  { dir: 'mobile', scripts: ['typecheck', 'test'] },
];

function findMissingScript(projectDir, scripts) {
  const packageJson = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
  return scripts.find((script) => !(packageJson.scripts && packageJson.scripts[script]));
}

function tail(output) {
  return output.trim().split('\n').slice(-15).join('\n');
}

function runBuildTest(projectRoot) {
  const projects = PROJECTS.filter(({ dir }) =>
    fs.existsSync(path.join(projectRoot, dir, 'package.json')),
  );

  if (projects.length === 0) {
    const known = PROJECTS.map(({ dir }) => `${dir}/`).join(' or ');
    return { ok: false, summary: `No ${known} with a package.json was found to validate.` };
  }

  for (const { dir, scripts } of projects) {
    const projectDir = path.join(projectRoot, dir);
    let missingScript;
    try {
      missingScript = findMissingScript(projectDir, scripts);
    } catch (err) {
      return { ok: false, summary: `[${dir}/] package.json could not be read: ${err.message}` };
    }
    if (missingScript) {
      return { ok: false, summary: `[${dir}/] package.json is missing the required script "${missingScript}".` };
    }

    try {
      execSync(scripts.map((script) => `npm run ${script}`).join(' && '), {
        cwd: projectDir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      const output = `${err.stdout || ''}${err.stderr || ''}`;
      return { ok: false, summary: `[${dir}/] ${tail(output) || err.message}` };
    }
  }

  return { ok: true };
}

module.exports = { runBuildTest };
