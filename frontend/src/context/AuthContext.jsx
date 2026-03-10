import { useCallback, useMemo, useState } from 'react'
import api from '../services/api'
import { AuthContext } from './auth-context'

const ACCESS_TOKEN_KEY = 'varta-access-token'

function parseJwt(token) {
  try {
    const payload = token.split('.')[1]
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

function isTokenExpired(token) {
  const payload = parseJwt(token)
  if (!payload?.exp) return true
  return payload.exp * 1000 <= Date.now()
}

function getTokenFromResponse(data) {
  return data?.accessToken || data?.token || data?.jwt || null
}

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(() => {
    const savedToken = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (savedToken && !isTokenExpired(savedToken)) {
      return savedToken
    }

    localStorage.removeItem(ACCESS_TOKEN_KEY)
    return null
  })
  const isAuthLoading = false //

  const saveToken = useCallback((token) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, token)
    setAccessToken(token)
  }, [])
  // this is array is called : "Dependency array" it show the function's calling depends on them

  const login = useCallback(async ({ email, password }) => {
    const response = await api.post('/auth/login', { email, password })
    const token = getTokenFromResponse(response.data)

    if (!token) {
      throw new Error('Login succeeded but JWT access token was not returned by backend.')
    }

    saveToken(token)
    return response.data
  }, [saveToken])

  const signup = useCallback(async ({ fullName, email, password }) => {
    const response = await api.post('/auth/signup', {
      fullName,
      email,
      password,
    })
    const token = getTokenFromResponse(response.data)

    if (!token) {
      throw new Error('Signup succeeded but JWT access token was not returned by backend.')
    }

    saveToken(token)
    return response.data
  }, [saveToken])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // Clear client auth state even if backend logout call fails.
    } finally {
      localStorage.removeItem(ACCESS_TOKEN_KEY)
      setAccessToken(null)
    }
  }, [])

  const requestPasswordResetOtp = useCallback(async ({ email }) => {
    const response = await api.post('/auth/forgot-password', { email })
    return response.data
  }, [])

  const resetPasswordWithOtp = useCallback(async ({ email, otp, newPassword }) => {
    const response = await api.post('/auth/reset-password', { email, otp, newPassword })
    return response.data
  }, [])

  const value = useMemo(
    () => ({
      accessToken,
      isAuthenticated: Boolean(accessToken),
      isAuthLoading,
      login,
      signup,
      logout,
      requestPasswordResetOtp,
      resetPasswordWithOtp,
    }),
    [accessToken, isAuthLoading, login, signup, logout, requestPasswordResetOtp, resetPasswordWithOtp],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
