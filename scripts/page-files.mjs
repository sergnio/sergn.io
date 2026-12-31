// Where the prerender writes each URL. vite.config.ts sets
// `autoSubfolderIndex: false`, so /coffee is coffee.html rather than
// coffee/index.html: Netlify serves a flat file at the extensionless URL, but
// redirects a directory index to its trailing-slash form, which is not the
// canonical URL the page declares.

/** The prerendered file, relative to dist/client, that serves `url`. */
export const pageFile = (url) =>
  url === '/' ? 'index.html' : `${url.replace(/^\/+/, '')}.html`

/** The URL a prerendered file, relative to dist/client, is served at. */
export const pageUrl = (file) => {
  const normalized = file.split('\\').join('/')
  return normalized === 'index.html'
    ? '/'
    : `/${normalized.replace(/\.html$/, '')}`
}

/**
 * A directory index anywhere but the site root, which Netlify serves only at
 * a trailing-slash URL that 301s away from the canonical one.
 */
export const isDirectoryIndex = (file) => {
  const normalized = file.split('\\').join('/')
  return normalized !== 'index.html' && /(^|\/)index\.html$/.test(normalized)
}
