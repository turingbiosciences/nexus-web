/**
 * Same-origin reverse proxy to the internal Nexus API.
 *
 * This route is what makes the API private. The browser calls
 * /api/turing/<whatever> on this origin; this handler forwards it to
 * TURING_API_INTERNAL_URL (http://api:8080 in the compose stack), which is not
 * published to the host and therefore unreachable from the internet or the VPC.
 *
 * Four properties matter here and are easy to break:
 *
 *   1. AUTHENTICATION FIRST. Without the Logto check below this becomes an open
 *      relay that hands the whole internal API to the internet — strictly worse
 *      than the public API it replaces.
 *   2. STREAMING BOTH WAYS. The training-status endpoint is server-sent events,
 *      and uploads can be gigabytes. Buffering either would break it, so the
 *      request and response bodies are passed through as streams.
 *   3. THE TOKEN STAYS SERVER-SIDE. It is attached here and never serialized
 *      into a response.
 *   4. THE USER COMES FROM THE SESSION. The token is the same for everyone, so
 *      the API learns who is asking from USER_HEADER. It trusts that header from
 *      this app, which means a browser must never be able to set it.
 */

import { NextRequest, NextResponse } from 'next/server';
import LogtoClient from '@logto/next/edge';
import { logtoConfig } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { getM2MToken } from '@/lib/api/m2m-token';

// Node runtime: the edge runtime cannot reach a Docker-internal hostname, and
// duplex request streaming needs undici.
export const runtime = 'nodejs';
// Never cache or statically analyse this route.
export const dynamic = 'force-dynamic';

/**
 * A LogtoClient PER REQUEST, not one shared at module scope.
 *
 * @logto/next's edge client keeps per-request cookie storage on the instance:
 *
 *   async createNodeClientFromEdgeRequest(request) {
 *     this.storage = new CookieStorage({ ... });   // instance state
 *     await this.storage.init();                   // async gap
 *     ... { storage: this.storage }
 *   }
 *
 * Shared across concurrent requests that is a race. Request A assigns its
 * storage and yields at the await; request B overwrites this.storage with a
 * freshly constructed, uninitialised one; A resumes and builds its client from
 * B's storage, finds no session, and returns a bare {isAuthenticated: false}.
 * The proxy then correctly turns that into a 401.
 *
 * It cost about one request per page load -- whichever lost the interleave --
 * and looked like an authentication failure on a session that was provably
 * valid: two requests 11ms apart, byte-identical cookie (same SHA-256 digest,
 * same 1259 bytes), opposite answers. It never reproduced from the console
 * because requests there do not overlap.
 *
 * Constructing one per request is cheap; it only wires config.
 */
function createLogtoClient(): LogtoClient {
  return new LogtoClient(logtoConfig);
}

/** Tells the API which user a request is for. Must match app/auth.py there. */
const USER_HEADER = 'x-nexus-user';

/**
 * Headers we must not copy upstream. Hop-by-hop headers are meaningless across
 * a proxy boundary, and `authorization`/`cookie` are dropped deliberately: the
 * upstream call is authenticated by the token we attach, not by whatever the
 * browser sent. Forwarding the session cookie would let a caller smuggle
 * credentials into the internal API.
 */
const STRIPPED_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-authorization',
  'proxy-authenticate',
  'te',
  'trailer',
  'authorization',
  'cookie',
  // Set below from the session. A copy from the browser would let one user act
  // as another.
  USER_HEADER,
  'content-length',
  // Let undici negotiate its own encoding; a forwarded value can produce a body
  // the runtime will not decode.
  'accept-encoding',
]);

// Mount path of this proxy. Upstream path-absolute Location headers are
// rewritten under it; see the response handling below.
const PROXY_PREFIX = '/api/turing';

const STRIPPED_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'content-encoding',
  'content-length',
  // The API sets its own CORS headers for the old cross-origin world. Same-origin
  // now, so drop them rather than emit a conflicting policy.
  'access-control-allow-origin',
  'access-control-allow-credentials',
]);

function internalBaseUrl(): string {
  const base = process.env.TURING_API_INTERNAL_URL;
  if (!base) {
    throw new Error('Missing TURING_API_INTERNAL_URL environment variable');
  }
  // Loop rather than /\/+$/: that pattern backtracks super-linearly on input
  // that is mostly slashes, and getApiBaseUrl already strips trailing slashes
  // this way.
  let url = base;
  while (url.endsWith('/')) {
    url = url.slice(0, -1);
  }
  return url;
}

async function handle(
  req: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> }
): Promise<Response> {
  // --- 1. Authenticate -----------------------------------------------------
  let userId: string;
  try {
    const { isAuthenticated, claims } =
      await createLogtoClient().getLogtoContext(req, {
        // This route needs to know whether there is a valid session and whose
        // it is. Both come from the cookie. No reason to also fetch userInfo or
        // organization tokens from Logto on every proxied API request.
        fetchUserInfo: false,
        getAccessToken: false,
        getOrganizationToken: false,
      });

    if (!isAuthenticated) {
      // Logged because this branch is otherwise invisible: it returns 401
      // without touching the API, so nothing appears in either app's logs and
      // the failure looks like it came from nowhere. Path and cookie presence
      // tell "no session" apart from "session not readable here" without
      // putting anything sensitive in the log.
      logger.warn(
        {
          path: req.nextUrl.pathname,
          method: req.method,
          hasCookie: req.headers.has('cookie'),
        },
        'API proxy rejected request: no authenticated Logto session'
      );
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!claims?.sub) {
      logger.error(
        { path: req.nextUrl.pathname, method: req.method },
        'API proxy rejected request: session has no user ID'
      );
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    userId = claims.sub;
  } catch (err) {
    logger.error({ err }, 'API proxy authentication check failed');
    return NextResponse.json(
      { error: 'Authentication verification failed' },
      { status: 401 }
    );
  }

  // --- 2. Build the upstream URL -------------------------------------------
  // Next 15+ delivers params as a promise.
  const { path } = await ctx.params;
  const segments = path ?? [];

  // Defence in depth. Next.js will not put '..' in a catch-all segment, but the
  // cost of being certain is one line.
  if (segments.some((s) => s === '..' || s === '.' || s.includes('\0'))) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  const search = req.nextUrl.search;
  let upstream: string;
  try {
    upstream = `${internalBaseUrl()}/${segments.map(encodeURIComponent).join('/')}${search}`;
  } catch (err) {
    logger.error({ err }, 'API proxy misconfigured');
    return NextResponse.json({ error: 'Proxy misconfigured' }, { status: 500 });
  }

  // --- 3. Attach the server-side token -------------------------------------
  let token: string;
  try {
    token = await getM2MToken();
  } catch (err) {
    logger.error({ err }, 'API proxy could not obtain an access token');
    return NextResponse.json(
      { error: 'Upstream authentication failed' },
      { status: 502 }
    );
  }

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!STRIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  headers.set('authorization', `Bearer ${token}`);
  headers.set(USER_HEADER, userId);
  // Give the API something useful in its logs.
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) headers.set('x-forwarded-for', forwardedFor);

  // --- 4. Forward, streaming in both directions ----------------------------
  const hasBody = !['GET', 'HEAD'].includes(req.method);

  try {
    const res = await fetch(upstream, {
      method: req.method,
      headers,
      body: hasBody ? req.body : undefined,
      // Required by undici whenever body is a stream. Without it, any request
      // with a body throws before leaving the process.
      ...(hasBody ? { duplex: 'half' as const } : {}),
      redirect: 'manual',
      cache: 'no-store',
    });

    const responseHeaders = new Headers();
    res.headers.forEach((value, key) => {
      if (!STRIPPED_RESPONSE_HEADERS.has(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    });

    // Rewrite upstream absolute-path redirects back under this proxy.
    //
    // The API has no idea it is being proxied -- its ASGI root_path is empty --
    // so it emits Location headers rooted at its own origin, e.g. the TUS
    // create returning `/tus/<project>/<upload>`. A browser resolves that
    // against THIS origin and lands on /tus/... , which the Next.js app does
    // not serve, so the upload 404s on its first PATCH. Prefixing restores the
    // path the client must actually call. Absolute URLs are left alone: those
    // point somewhere else on purpose (Spaces presigned links, for instance).
    const location = responseHeaders.get('location');
    if (location?.startsWith('/') && !location.startsWith(`${PROXY_PREFIX}/`)) {
      responseHeaders.set('location', `${PROXY_PREFIX}${location}`);
    }

    // Server-sent events: make sure nothing downstream buffers this. Caddy is
    // already configured with flush_interval -1; this covers the Next.js side.
    if (responseHeaders.get('content-type')?.includes('text/event-stream')) {
      responseHeaders.set('cache-control', 'no-cache, no-transform');
      responseHeaders.set('x-accel-buffering', 'no');
      responseHeaders.delete('content-encoding');
    }

    // Passing res.body through un-consumed is what preserves streaming.
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: responseHeaders,
    });
  } catch (err) {
    logger.error(
      { err, method: req.method },
      'API proxy upstream request failed'
    );
    return NextResponse.json(
      { error: 'Upstream request failed' },
      { status: 502 }
    );
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const HEAD = handle;
// OPTIONS is forwarded rather than answered locally because resumable uploads
// use it for capability discovery: tus-js-client reads Tus-Resumable,
// Tus-Version and Tus-Extension off the response. Answering here with a stock
// CORS preflight would strip those and silently push every upload onto the XHR
// fallback path.
export const OPTIONS = handle;
