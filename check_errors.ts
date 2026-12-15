import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function checkErrors() {
  try {
    const { stdout, stderr } = await execAsync('npx tsc --noEmit', {
      cwd: process.cwd()
    });
    console.log(stdout);
    console.error(stderr);
  } catch (error) {
    console.log('TypeScript errors:');
    console.log(error.message);
  }
}

checkErrors();