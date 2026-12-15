const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 3000;
const publicDir = path.join(__dirname, 'public');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function safeFile(root, urlPath) {
  const file = path.resolve(root, `.${urlPath}`);
  return file === root || file.startsWith(`${root}${path.sep}`) ? file : null;
}

function sendFile(res, file) {
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500);
      res.end(error.code === 'ENOENT' ? '404 Not Found' : '500 Internal Server Error');
      return;
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}

http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (req.method !== 'GET') {
    res.writeHead(405);
    res.end('405 Method Not Allowed');
    return;
  }
  if (urlPath === '/preview') {
    res.writeHead(302, { Location: '/preview/' });
    res.end();
    return;
  }

  const preview = urlPath.startsWith('/preview/');
  const relative = preview ? urlPath.slice('/preview/'.length) || 'index.html' : urlPath === '/' ? 'index.html' : urlPath.slice(1);
  const file = safeFile(publicDir, `/${relative}`);
  if (!file) {
    res.writeHead(403);
    res.end('403 Forbidden');
    return;
  }
  if (preview && relative === 'index.html') {
    fs.readFile(file, 'utf8', (error, html) => {
      if (error) {
        res.writeHead(404);
        res.end('404 Not Found');
        return;
      }
      const base = '<base href="/preview/">';
      html = /<base\b[^>]*>/i.test(html) ? html : html.replace(/<head\b[^>]*>/i, match => `${match}${base}`);
      res.writeHead(200, { 'Content-Type': types['.html'] });
      res.end(html);
    });
    return;
  }
  sendFile(res, file);
}).listen(port, () => console.log(`Caesarion running at http://localhost:${port}`));
