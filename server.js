const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;

function getPaintColors() {
  const bodyDir = path.join(ROOT, 'images', 'C5', 'Body');
  if (!fs.existsSync(bodyDir)) return [];
  return fs.readdirSync(bodyDir)
    .filter(name => fs.statSync(path.join(bodyDir, name)).isDirectory())
    .sort();
}

function getPaintImages(color) {
  const colorDir = path.join(ROOT, 'images', 'C5', 'Body', color);
  if (!fs.existsSync(colorDir)) return [];
  const exts = ['.webp', '.jpg', '.jpeg', '.png', '.gif'];
  return fs.readdirSync(colorDir)
    .filter(name => exts.includes(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function getWheelImages() {
  const wheelsDir = path.join(ROOT, 'images', 'wheelsMain');
  if (!fs.existsSync(wheelsDir)) return [];
  const exts = ['.webp', '.jpg', '.jpeg', '.png', '.gif'];
  return fs.readdirSync(wheelsDir)
    .filter(name => exts.includes(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function getWheelOptions() {
  const wheelsMainDir = path.join(ROOT, 'images', 'wheelsMain');
  const mainFiles = fs.existsSync(wheelsMainDir)
    ? fs.readdirSync(wheelsMainDir).filter(n => /\.(webp|jpg|jpeg|png|gif)$/i.test(n))
    : [];
  const wheelsBase = path.join(ROOT, 'images', 'C5', 'Wheels');
  const typeColorPairs = [];
  if (fs.existsSync(wheelsBase)) {
    const wheelTypes = fs.readdirSync(wheelsBase)
      .filter(name => fs.statSync(path.join(wheelsBase, name)).isDirectory())
      .sort();
    for (const type of wheelTypes) {
      const typeDir = path.join(wheelsBase, type);
      const colors = fs.readdirSync(typeDir)
        .filter(name => fs.statSync(path.join(typeDir, name)).isDirectory())
        .sort();
      for (const color of colors) {
        typeColorPairs.push({ type, color, layerPath: `images/C5/Wheels/${type}/${color}` });
      }
    }
  }
  const options = mainFiles
    .map((filename) => {
      const base = filename.replace(/\.[^.]+$/, '').toLowerCase();
      const match = typeColorPairs.find(({ type, color }) =>
        base.includes(type.toLowerCase()) && base.includes(color.toLowerCase())
      );
      if (!match) return null;
      const label = filename.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
      return {
        value: filename,
        label,
        layerPath: match.layerPath,
        mainImage: `images/wheelsMain/${filename}`
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.label.localeCompare(b.label));
  return options;
}

function getCaliperImages(color) {
  const colorDir = path.join(ROOT, 'images', 'C5', 'Calipers', color);
  if (!fs.existsSync(colorDir)) return [];
  const exts = ['.webp', '.jpg', '.jpeg', '.png', '.gif'];
  return fs.readdirSync(colorDir)
    .filter(name => exts.includes(path.extname(name).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

const server = http.createServer((req, res) => {
  if (req.url === '/api/paint-colors') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(getPaintColors()));
    return;
  }

  if (req.url === '/api/wheel-images') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(getWheelImages()));
    return;
  }

  if (req.url === '/api/wheel-options') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(getWheelOptions()));
    return;
  }

  const caliperImagesMatch = req.url.match(/^\/api\/caliper-images\?color=(.+)$/);
  if (caliperImagesMatch) {
    const color = decodeURIComponent(caliperImagesMatch[1]);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(getCaliperImages(color)));
    return;
  }

  const paintImagesMatch = req.url.match(/^\/api\/paint-images\?color=(.+)$/);
  if (paintImagesMatch) {
    const color = decodeURIComponent(paintImagesMatch[1]);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(getPaintImages(color)));
    return;
  }

  const urlPath = req.url === '/' ? 'index.html' : decodeURIComponent(req.url).replace(/^\//, '');
  const filePath = path.join(ROOT, urlPath);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath);
  const types = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webp': 'image/webp',
  };
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Configurator server: http://localhost:${PORT}`);
});
