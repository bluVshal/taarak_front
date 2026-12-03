const BASE = import.meta.env.VITE_API_URL ?? ''
const UNREACHABLE = 'The loyalty service can’t be reached right now. Please try again in a moment.'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
    // No answer from the API itself: the request may or may not have arrived.
    this.unreachable = status === 0 || message === UNREACHABLE
  }
}

/** Calls the API and returns the parsed JSON, or throws an ApiError with a message fit to show. */
export async function api(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${BASE}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, UNREACHABLE)
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(response.status, data?.error ?? UNREACHABLE)
  return data
}
