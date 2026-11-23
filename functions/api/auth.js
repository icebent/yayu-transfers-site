const origin = 'https://www.yayutransfers.com';
export const callback = origin + '/api/callback';
export const cookie = '__Host-yayu-cms-state';
export const cookieOptions = 'Path=/; Secure; HttpOnly; SameSite=Lax';

export function onRequestGet({ request, env }) {
  if (new URL(request.url).origin !== origin) return Response.redirect(origin + '/admin/', 302);
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return new Response('CMS login has not been configured.', { status: 503 });
  }

  const state = crypto.randomUUID();
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: callback,
    scope: 'public_repo',
    state,
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: url.href,
      'Cache-Control': 'no-store',
      'Set-Cookie': `${cookie}=${state}; ${cookieOptions}; Max-Age=600`,
    },
  });
}
