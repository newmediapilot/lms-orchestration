const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const repoDir = path.join(process.cwd(), 'node_modules', '.lms-orchestration');
const historyDir = path.join(process.cwd(), 'history');

function createRepo() {
  if (!fs.existsSync(repoDir)) {
    fs.mkdirSync(repoDir, { recursive: true });
    execSync('git init', { cwd: repoDir, stdio: 'inherit' });
  }
  // Ensure .gitkeep exists
  const gitkeepPath = path.join(repoDir, '.gitkeep');
  fs.writeFileSync(gitkeepPath, '');
    execSync('git add .gitkeep', { cwd: repoDir, stdio: 'inherit' });
    try {
      execSync('git commit -m "initial commit"', { cwd: repoDir, stdio: 'inherit' });
    } catch (e) {}
}

function recoverFromHistory() {
  if (!fs.existsSync(historyDir)) return false;
  const archives = fs.readdirSync(historyDir).filter(f => f.endsWith('.tar'));
  if (!archives.length) return false;
  // pick latest based on name sort
  archives.sort();
  const archive = path.join(historyDir, archives[archives.length - 1]);
  if (fs.existsSync(repoDir)) {
    fs.rmdirSync(repoDir, { recursive: true });
  }
  execSync(`tar -xf ${archive} -C node_modules`, { stdio: 'inherit' });
  return true;
}

function main() {
  // Ensure history dir exists
  if (!fs.existsSync(historyDir)) {
    fs.mkdirSync(historyDir, { recursive: true });
  }
  const recovered = recoverFromHistory();
  if (recovered) {
    console.log('Recovered repository from history archive.');
  } else {
    createRepo();
    console.log('Initialized fresh repository.');
  }
}

main();