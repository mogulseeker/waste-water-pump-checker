import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { config } from './config.js';
import { Monitor } from './monitor.js';

const monitor = new Monitor();
const page = readFileSync(new URL('../public/index.html', import.meta.url));

const send = (res, code, type, body) => {
  res.writeHead(code, { 'Content-Type': type });
  res.end(body);
};

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/') return send(res, 200, 'text/html', page);
  if (url.pathname === '/api/status') {
    return send(res, 200, 'application/json', JSON.stringify({ ...monitor.state, simulate: config.simulate }));
  }
  // Test hook: only exists in simulate mode.
  if (config.simulate && url.pathname === '/api/simulate' && req.method === 'POST') {
    monitor.simulated = url.searchParams.get('state') === 'down' ? 'down' : 'up';
    await monitor.poll();
    await monitor.poll();
    return send(res, 200, 'application/json', JSON.stringify(monitor.state));
  }
  send(res, 404, 'text/plain', 'not found');
}).listen(config.port, () => {
  console.log(`Pump checker on http://localhost:${config.port}${config.simulate ? ' (SIMULATED)' : ''}`);
  monitor.start();
});
