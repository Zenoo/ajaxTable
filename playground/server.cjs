const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const path = require('node:path');
const inventory = require('./inventory.json');

const root = path.join(__dirname, '..');
const assets = new Map([
  ['/', ['playground/index.html', 'text/html']],
  ['/playground.js', ['playground/playground.js', 'text/javascript']],
  ['/inventory.json', ['playground/inventory.json', 'application/json']],
  ['/ajaxTable.js', ['ajaxTable.js', 'text/javascript']],
  ['/ajaxTable.min.css', ['ajaxTable.min.css', 'text/css']],
  ['/vendor/jquery.js', ['node_modules/jquery/dist/jquery.min.js', 'text/javascript']],
  ['/vendor/slick-loader.js', ['node_modules/slick-loader/slick-loader.min.js', 'text/javascript']],
  ['/vendor/slick-loader.css', ['node_modules/slick-loader/slick-loader.min.css', 'text/css']],
  ['/vendor/csv-export.js', ['node_modules/csvexporter/csvExport.min.js', 'text/javascript']],
  ['/vendor/excel-export.js', ['node_modules/jquery-excel-exporter/excel-export.min.js', 'text/javascript']],
]);

async function getInventory(request) {
  request.setEncoding('utf8');
  let body = '';
  for await (const chunk of request) body += chunk;

  const { page = 1, orderBy = 0, order = 'asc', search = [] } = JSON.parse(body);
  const rows = inventory.filter((row) => row.every((cell, index) =>
    String(cell).toLowerCase().includes(String(search[index] ?? '').toLowerCase()),
  ));
  const sortColumn = [0, 1, 2].includes(orderBy) ? orderBy : 0;
  const direction = order === 'desc' ? -1 : 1;
  rows.sort((a, b) => {
    const first = a[sortColumn];
    const second = b[sortColumn];
    const comparison = typeof first === 'number' ? first - second : first.localeCompare(second);
    return comparison * direction;
  });

  const offset = Number.isSafeInteger(page) && page > 0 ? (page - 1) * 10 : 0;
  return {
    // Only the fixed dummy data is rendered into HTML.
    data: rows.slice(offset, offset + 10).map((row) => `<tr><td>${row.join('</td><td>')}</td></tr>`),
    total: rows.length,
  };
}

const server = createServer(async (request, response) => {
  if (request.method === 'POST' && request.url === '/inventory') {
    try {
      const result = await getInventory(request);
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(result));
    } catch {
      response.writeHead(400).end('Invalid inventory request');
    }
    return;
  }

  const asset = request.method === 'GET' && assets.get(request.url);
  if (!asset) {
    response.writeHead(404).end('Not found');
    return;
  }

  try {
    const [file, type] = asset;
    const content = await readFile(path.join(root, file));
    response.writeHead(200, {
      'Content-Type': `${type}; charset=utf-8`,
      'Cache-Control': 'no-store',
    });
    response.end(content);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end('Could not load playground file');
  }
});

server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => {
  console.log(`ajaxTable playground at http://127.0.0.1:${server.address().port}`);
});
