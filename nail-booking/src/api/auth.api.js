import { apiGet, apiPost, setAccessToken, clearAccessToken } from './client'

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function formatAuthUser(user) {
  if (!user) return null
  return {
    id: user.id,
    name: user.name,
    initials: getInitials(user.name),
    role: user.role,
    email: user.email,
    phone: user.phone,
    locale: user.locale,
  }
}

export async function loginApi({ email, password }) {
  const res = await apiPost(
    '/api/auth/login',
    { email, password },
    { auth: false }
  )

  const accessToken = res?.data?.accessToken
  const user = formatAuthUser(res?.data?.user)

  if (!accessToken || !user) {
    throw new Error('Nieprawidłowa odpowiedź serwera logowania.')
  }

  setAccessToken(accessToken)

  return {
    accessToken,
    user,
  }
}

export async function fetchMeApi({ signal } = {}) {
  const res = await apiGet('/api/auth/me', {}, { signal, auth: true })
  return formatAuthUser(res?.data)
}

export function logoutApi() {
  clearAccessToken()
}
