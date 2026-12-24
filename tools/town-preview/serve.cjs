// Separate loopback server. Only expose the preview and the game assets it uses.
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const {join} = require('node:path');
const types = {html:'text/html', js:'text/javascript', css:'text/css', woff:'font/woff'};

const server = createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  const path = url === '/' ? '/index.html' : url;
  if (!/^\/(index\.html|town\.css|preview\.js|dist\/((world|art|town|towndraw|townmap)\.js|(style|town)\.css|saltwind\.woff))$/.test(path)) {
    return res.writeHead(404).end();
  }
  try {
    const root = path.startsWith('/dist/') ? join(__dirname, '../..') : __dirname;
    const file = await readFile(join(root, path));
    res.writeHead(200, {'Content-Type': types[path.split('.').pop()]}).end(file);
  } catch {
    res.writeHead(500).end();
  }
});
if (require.main === module) {
  server.listen(4180, '127.0.0.1', () => console.log('Town preview at http://127.0.0.1:4180/'));
}
module.exports = server;
