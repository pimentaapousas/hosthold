import { AppError, toErrorResponse } from './errors.js'

/**
 * @param {import('node:http').IncomingMessage} req
 * @returns {Promise<unknown>}
 */
export async function readJsonBody(req) {
  const chunks = []
  for await (const chunk of req) {
    chunks.push(chunk)
  }

  if (chunks.length === 0) {
    return {}
  }

  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw.trim()) {
    return {}
  }

  try {
    return JSON.parse(raw)
  } catch {
    throw new AppError('INVALID_JSON', 400)
  }
}

/**
 * @param {import('node:http').ServerResponse} res
 * @param {number} status
 * @param {unknown} payload
 */
export function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  })
  res.end(body)
}

/**
 * @param {import('node:http').ServerResponse} res
 * @param {unknown} err
 */
export function sendError(res, err) {
  const { status, body } = toErrorResponse(err)
  sendJson(res, status, body)
}

/**
 * @param {string | undefined} url
 * @returns {{ pathname: string, searchParams: URLSearchParams }}
 */
export function parseUrl(url = '/') {
  const parsed = new URL(url, 'http://localhost')
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/'
  return { pathname, searchParams: parsed.searchParams }
}

/**
 * @param {string} pattern ex: /users/:id
 * @param {string} pathname
 * @returns {Record<string, string> | null}
 */
export function matchPath(pattern, pathname) {
  const patternParts = pattern.split('/').filter(Boolean)
  const pathParts = pathname.split('/').filter(Boolean)

  if (patternParts.length !== pathParts.length) {
    return null
  }

  /** @type {Record<string, string>} */
  const params = {}
  for (let i = 0; i < patternParts.length; i += 1) {
    const expected = patternParts[i]
    const actual = pathParts[i]
    if (expected.startsWith(':')) {
      params[expected.slice(1)] = decodeURIComponent(actual)
      continue
    }
    if (expected !== actual) {
      return null
    }
  }
  return params
}
