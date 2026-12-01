import { JSDOM, VirtualConsole } from 'jsdom';
import fs from 'fs';
import path from 'path';

const virtualConsole = new VirtualConsole();
virtualConsole.on('error', (...args) => console.error('[BROWSER ERROR]', ...args));
virtualConsole.on('jsdomError', (err) => console.error('[JSDOM EXCEPTION]', err));

async function runHeadlessTest() {
  console.log('Running detailed headless execution test...');
  
  try {
    const distDir = path.resolve(process.cwd(), 'dist');
    const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    const files = fs.readdirSync(path.join(distDir, 'assets'));
    const jsFile = files.find(f => f.endsWith('.js'));
    const jsCode = fs.readFileSync(path.join(distDir, 'assets', jsFile), 'utf8');

    const dom = new JSDOM(html, {
      url: 'http://localhost:3001/',
      runScripts: 'dangerously',
      virtualConsole
    });

    const scriptEl = dom.window.document.createElement('script');
    scriptEl.textContent = jsCode;
    dom.window.document.body.appendChild(scriptEl);

    await new Promise(resolve => setTimeout(resolve, 1000));

    const root = dom.window.document.getElementById('root');
    console.log('\n--- ROOT INNER HTML AFTER JS EXECUTION ---');
    console.log('Length:', root?.innerHTML?.length || 0);
    console.log('Snippet:', root?.innerHTML?.substring(0, 500));

  } catch (err) {
    console.error('Execution test error:', err);
  }
}

runHeadlessTest();
