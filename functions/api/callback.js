import { callback, cookie, cookieOptions } from './auth.js';

const origin = new URL(callback).origin;

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const savedState = (request.headers.get('Cookie') || '')
    .split(';').map(value => value.trim())
    .find(value => value.startsWith(cookie + '='))?.slice(cookie.length + 1);
  const headers = {
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Set-Cookie': `${cookie}=; ${cookieOptions}; Max-Age=0`,
  };

  if (url.origin !== origin || !savedState || url.searchParams.get('state') !== savedState) {
    return new Response('Invalid login session. Open /admin/ and try again.', { status: 400, headers });
  }

  const code = url.searchParams.get('code');
  if (!code || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return new Response('GitHub authorization could not be completed.', { status: 400, headers });
  }

  try {
    const result = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        redirect_uri: callback,
        code,
      }),
    });
    const { access_token: token } = await result.json();
    if (!result.ok || !token) throw new Error('Token exchange failed');

    const identity = await fetch('https://api.github.com/user', {
      headers: { Authorization: 'Bearer ' + token, 'User-Agent': 'YAYU-Transfers-CMS' },
    });
    if (!identity.ok || (await identity.json()).login?.toLowerCase() !== 'icebent') {
      return new Response('Use the icebent GitHub account to sign in.', { status: 403, headers });
    }

    const message = 'authorization:github:success:' + JSON.stringify({ token, provider: 'github' });
    const nonce = crypto.randomUUID();
    const encoded = JSON.stringify(message).replace(/</g, '\\u003c');
    return new Response(`<!doctype html><meta charset="utf-8"><title>GitHub login</title>
<p>登录完成，可以返回内容管理后台。</p>
<script nonce="${nonce}">
  if (window.opener) {
    const origin = ${JSON.stringify(origin)};
    window.addEventListener('message', event => {
      if (event.origin === origin && event.source === window.opener) {
        window.opener.postMessage(${encoded}, origin);
      }
    });
    window.opener.postMessage('authorizing:github', origin);
  }
</script>`, {
      headers: {
        ...headers,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; frame-ancestors 'none'`,
      },
    });
  } catch {
    return new Response('GitHub login failed. Open /admin/ and try again.', { status: 502, headers });
  }
}
