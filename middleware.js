// Password protection for the whole site (runs on Vercel before any page loads).
// The password is NOT stored in the code. Set it in Vercel as the
// environment variable SITE_PASSWORD. Any username works.

export const config = {
  matcher: '/(.*)',
};

export default function middleware(request) {
  const password = process.env.SITE_PASSWORD;

  // If no password is set, block everything instead of leaving the site open.
  if (!password) {
    return new Response('Site password is not configured.', { status: 503 });
  }

  const header = request.headers.get('authorization') || '';
  if (header.startsWith('Basic ')) {
    try {
      const decoded = atob(header.slice(6));
      const given = decoded.slice(decoded.indexOf(':') + 1);
      if (given === password) {
        return; // correct password: continue to the page
      }
    } catch (e) {
      // fall through to the login prompt
    }
  }

  return new Response('Password required.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Portfolio", charset="UTF-8"' },
  });
}
