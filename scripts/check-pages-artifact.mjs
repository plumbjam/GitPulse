import { readFile, readdir } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'

const output = resolve(process.argv[2] ?? 'dist')
const base = '/GitPulse/'
const publicFiles = ['index.html', 'gitpulse-icon.png', 'gitpulse-preview.jpg']
const generatedAsset = /^assets\/[\w-]+-[\w-]{8}\.(?:css|js|png)$/
const files = new Set()
const configuredCalendar = process.env.VITE_GITPULSE_PUBLIC_CALENDAR_URL?.trim()
const allowedCalendar = configuredCalendar ? new URL(configuredCalendar) : undefined
const configuredViewer = process.env.VITE_GITPULSE_VIEWER_CALENDAR_URL?.trim()
const allowedViewer = configuredViewer ? new URL(configuredViewer) : undefined
const viewerClientId = process.env.VITE_GITPULSE_VIEWER_CLIENT_ID?.trim()
function checkEndpoint(endpoint, path) {
  if (
    endpoint &&
    (endpoint.protocol !== 'https:' ||
      ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname) ||
      endpoint.pathname !== path ||
      endpoint.username ||
      endpoint.password ||
      endpoint.search ||
      endpoint.hash)
  ) {
    throw new Error('Invalid Pages calendar URL for ' + path)
  }
}
checkEndpoint(allowedCalendar, '/api/public-calendar')
checkEndpoint(allowedViewer, '/oauth/github/calendar')
if (
  (allowedViewer || viewerClientId) &&
  (!allowedViewer || !allowedCalendar || !/^[A-Za-z\d]{20}$/.test(viewerClientId ?? ''))
) {
  throw new Error('Pages sign-in requires public and viewer calendar URLs and an OAuth client ID.')
}
const htmlReferences = /<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g
const forbiddenContent = [
  ['Developer OAuth connection UI', /GitHubConnectionPanel|github-token-input/],
  ...(!allowedViewer ? [['OAuth connection UI', /Log in with GitHub/]] : []),
  [
    'OAuth broker configuration',
    /https?:\/\/[^"'\s]*(?:workers\.dev|\/oauth\/github)|https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/])/i,
  ],
  ['Private key', /-----BEGIN (?:RSA )?PRIVATE KEY-----/],
  ['GitHub credential', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/],
  ['source map', /[#@]\s*sourceMappingURL\s*=/],
]

for (const entry of await readdir(output, { recursive: true, withFileTypes: true })) {
  const path = relative(output, join(entry.parentPath, entry.name)).replaceAll('\\', '/')
  if (entry.isDirectory() && path === 'assets') continue
  if (!entry.isFile() || (!publicFiles.includes(path) && !generatedAsset.test(path))) {
    throw new Error('Unexpected entry in Pages artifact: ' + path)
  }
  files.add(path)
  if (/\.(?:js|css|html)$/.test(path)) {
    const raw = await readFile(join(output, path), 'utf8')
    const content = [allowedCalendar, allowedViewer]
      .filter(Boolean)
      .reduce(
        (source, endpoint) =>
          source
            .replaceAll('"' + endpoint.href + '"', '""')
            .replaceAll("'" + endpoint.href + "'", "''"),
        raw,
      )
    for (const [label, pattern] of forbiddenContent) {
      if (pattern.test(content)) throw new Error(label + ' found in ' + path)
    }
  }
}

for (const path of publicFiles) {
  if (!files.has(path)) throw new Error('Missing Pages file: ' + path)
}

const html = await readFile(join(output, 'index.html'), 'utf8')
const assetUrls = Array.from(html.matchAll(htmlReferences), ([, url]) => url)
for (const url of assetUrls) {
  if (!url.startsWith(base) || !files.has(url.slice(base.length))) {
    throw new Error('Invalid Pages asset URL: ' + url)
  }
}
for (const suffix of ['.js', '.css', 'gitpulse-icon.png']) {
  if (!assetUrls.some((url) => url.endsWith(suffix))) {
    throw new Error('Missing Pages HTML asset reference: ' + suffix)
  }
}
if (!html.includes('https://plumbjam.github.io' + base + 'gitpulse-preview.jpg')) {
  throw new Error('Missing Pages social image URL')
}

console.log('Validated ' + files.size + ' static files for ' + base)
