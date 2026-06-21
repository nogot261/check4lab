import http from 'node:http';
import { pathToFileURL } from 'node:url';

const DEFAULT_LOGIN = 'dieuvina';
const DEFAULT_UPSTREAM = 'https://nd.kodaktor.ru/users';

function sendText(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

export function createServer({
  login = process.env.MOODLE_LOGIN || DEFAULT_LOGIN,
  upstreamBaseUrl = process.env.UPSTREAM_BASE_URL || DEFAULT_UPSTREAM,
  fetchImpl = globalThis.fetch,
} = {}) {
  return http.createServer(async (request, response) => {
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET');
      sendText(response, 405, 'Method Not Allowed');
      return;
    }

    const path = new URL(request.url || '/', 'http://localhost').pathname;

    if (path === '/healthz') {
      sendText(response, 200, 'ok');
      return;
    }

    if (path === '/login') {
      sendText(response, 200, login);
      return;
    }

    const match = path.match(/^\/id\/(\d+)$/);
    if (!match) {
      sendText(response, 404, 'Not Found');
      return;
    }

    try {
      const upstreamResponse = await fetchImpl(
        `${upstreamBaseUrl.replace(/\/$/, '')}/${match[1]}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(8_000),
        },
      );

      if (!upstreamResponse.ok) {
        sendText(response, upstreamResponse.status === 404 ? 404 : 502, 'User not found');
        return;
      }

      const user = await upstreamResponse.json();
      if (typeof user.login !== 'string') {
        sendText(response, 404, 'User login not found');
        return;
      }

      sendText(response, 200, user.login);
    } catch {
      sendText(response, 502, 'Upstream service unavailable');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number.parseInt(process.env.PORT || '10000', 10);
  const server = createServer();

  server.listen(port, '0.0.0.0', () => {
    console.log(`Listening on port ${port}`);
  });

  process.on('SIGTERM', () => {
    server.close(() => process.exit(0));
  });
}
