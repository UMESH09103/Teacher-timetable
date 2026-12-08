import app from '../server.js';

/**
 * Normalizes Vercel rewrite query paths (`__path`) back into `req.url`
 * before delegating to the Express app instance.
 *
 * @param {object} [options]
 * @param {string} [options.prefix=''] - Route prefix to ensure (e.g. '/api' for unified root deployments).
 */
export function createVercelHandler({ prefix = '' } = {}) {
  const normalizedPrefix = prefix ? `/${prefix.replace(/^\/+|\/+$/g, '')}` : '';

  return function handler(req, res) {
    const url = new URL(req.url || '/', 'http://localhost');

    if (url.searchParams.has('__path')) {
      const rawSubpath = (url.searchParams.get('__path') || '').replace(/^\/+/, '');
      url.searchParams.delete('__path');
      const encodedSubpath = rawSubpath
        ? rawSubpath
            .split('/')
            .map((segment) => encodeURIComponent(segment))
            .join('/')
        : '';
      const qs = url.searchParams.toString();
      const targetPath = encodedSubpath
        ? `${normalizedPrefix}/${encodedSubpath}`
        : normalizedPrefix || '/';
      req.url = `${targetPath}${qs ? `?${qs}` : ''}`;
    } else if (/^\/api\/index(?:\.m?js)?$/.test(url.pathname)) {
      const qs = url.searchParams.toString();
      req.url = `${normalizedPrefix || '/'}${qs ? `?${qs}` : ''}`;
    } else if (normalizedPrefix && !url.pathname.startsWith(normalizedPrefix)) {
      const subpath = url.pathname.replace(/^\/+/, '');
      const qs = url.searchParams.toString();
      const targetPath = subpath ? `${normalizedPrefix}/${subpath}` : normalizedPrefix;
      req.url = `${targetPath}${qs ? `?${qs}` : ''}`;
    }

    return app(req, res);
  };
}
