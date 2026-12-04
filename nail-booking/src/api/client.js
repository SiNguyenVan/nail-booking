const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')
export const ACCESS_TOKEN_KEY = 'access_token'

export function getAccessToken() {
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAccessToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(ACCESS_TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAccessToken() {
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY)
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(
  path,
  { method = 'GET', params = {}, body = undefined, signal, auth = true } = {}
) {
  const url = new URL(`${API_BASE_URL}${path}`)

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value))
    }
  })

  const headers = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getAccessToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  let payload = null
  try {
    payload = await response.json()
  } catch {
    // non-JSON response body
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message =
      payload?.message || payload?.error || `Request failed (${response.status})`
    const error = new Error(message)
    error.statusCode = response.status
    error.code = payload?.code
    throw error
  }

  return payload
}

export function apiGet(path, params = {}, options = {}) {
  return apiRequest(path, { ...options, method: 'GET', params })
}

export function apiPost(path, body = {}, options = {}) {
  return apiRequest(path, { ...options, method: 'POST', body })
}

export function apiPut(path, body = {}, options = {}) {
  return apiRequest(path, { ...options, method: 'PUT', body })
}

export function apiPatch(path, body = {}, options = {}) {
  return apiRequest(path, { ...options, method: 'PATCH', body })
}

export function apiDelete(path, options = {}) {
  return apiRequest(path, { ...options, method: 'DELETE' })
}
