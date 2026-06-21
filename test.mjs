import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createServer } from './server.mjs';

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

test('required routes work and upstream GET has no Content-Type header', async (t) => {
  const upstream = http.createServer((request, response) => {
    assert.equal(request.method, 'GET');
    assert.equal(request.url, '/users/3');
    assert.equal(request.headers['content-type'], undefined);
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ id: 3, login: 'Zhigulskiy' }));
  });
  const upstreamPort = await listen(upstream);
  t.after(() => close(upstream));

  const app = createServer({
    upstreamBaseUrl: `http://127.0.0.1:${upstreamPort}/users`,
  });
  const appPort = await listen(app);
  t.after(() => close(app));
  const baseUrl = `http://127.0.0.1:${appPort}`;

  const loginResponse = await fetch(`${baseUrl}/login`);
  assert.equal(loginResponse.status, 200);
  assert.equal(await loginResponse.text(), 'dieuvina');

  const idResponse = await fetch(`${baseUrl}/id/3`);
  assert.equal(idResponse.status, 200);
  assert.equal(await idResponse.text(), 'Zhigulskiy');

  assert.equal((await fetch(`${baseUrl}/healthz`)).status, 200);
  assert.equal((await fetch(`${baseUrl}/id/not-a-number`)).status, 404);
});
