import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const source = new URL('../', import.meta.url);
const output = new URL('out/', source);
const siteConfig = JSON.parse(await readFile(new URL('site-config.json', import.meta.url), 'utf8'));
const overrideUrl = process.env.SUPABASE_URL?.trim();
const overrideKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
const useOverride = overrideUrl || overrideKey;
const url = useOverride ? overrideUrl ?? '' : siteConfig.url;
const key = useOverride ? overrideKey ?? '' : siteConfig.key;

if (url || key || useOverride || process.env.GITHUB_ACTIONS === 'true') {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) || !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)) {
    throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to the project URL and publishable key.');
  }
}

await mkdir(output, { recursive: true });
const files = ['app.js', 'sync.js', 'words.js', 'word-families.js', 'favicon.svg', 'coast.svg', 'LICENSE.txt'];
await Promise.all([
  ...files.map(file => copyFile(new URL('public/' + file, source), new URL(file, output))),
  copyFile(new URL('account.js', import.meta.url), new URL('account.js', output)),
  copyFile(new URL('node_modules/@supabase/supabase-js/dist/umd/supabase.js', source), new URL('supabase.js', output)),
  copyFile(new URL('node_modules/@supabase/supabase-js/LICENSE', source), new URL('supabase-LICENSE.txt', output)),
  writeFile(new URL('pages-config.js', output), 'window.pagesConfig = ' + JSON.stringify({ url, key }) + ';\n'),
  writeFile(new URL('.nojekyll', output), ''),
]);

const html = await readFile(new URL('app/home.html', source), 'utf8');
await writeFile(new URL('index.html', output), html
  .replace(' data-login="SIGN_IN_URL" data-logout="SIGN_OUT_URL"', '')
  .replace('<script src="words.js"></script>', `<script src="words.js"></script>
<script src="pages-config.js"></script>
<script src="supabase.js"></script>
<script src="account.js?v=2"></script>`));
