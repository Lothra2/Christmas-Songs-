/* node sheet.js <three.min.js> : draws every icon with a real browser and writes art/ui.webp and uisheet.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), three = process.argv[2];
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u.endsWith('three.min.js') ? three : path.join(root, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(f)); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error|warn/.test(m.type()) && console.log(m.text().slice(0, 300)));
  await p.goto(`http://localhost:${srv.address().port}/tools/sheet.html`); let n = 0, total = 1; while (n < total) { total = await p.evaluate(i => window.bake(i, i + 12), n); n += 12; }
  const o = await p.evaluate(() => window.finish()); await b.close(); srv.close();
  fs.mkdirSync(path.join(root, 'art'), { recursive: true }); const png = path.join(process.env.TMPDIR || '/tmp', 'ui.png'); fs.writeFileSync(png, Buffer.from(o.png.split(',')[1], 'base64'));
  execFileSync('python3', ['-c', `from PIL import Image;Image.open(${JSON.stringify(png)}).save(${JSON.stringify(path.join(root, 'art/ui.webp'))},quality=90,method=6)`]);
  fs.writeFileSync(path.join(root, 'uisheet.js'), '/* made by tools/sheet.js: where each picture sits in art/ui.webp */\nwindow.UISHEET = ' + JSON.stringify({ src: 'art/ui.webp', cols: o.cols, rows: o.rows, size: 160, names: o.names }) + ';\n'); console.log(o.names.length, 'pictures', fs.statSync(path.join(root, 'art/ui.webp')).size);
})();
