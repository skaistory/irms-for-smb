import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const KEYCLOAK_URL = import.meta.env.VITE_KEYCLOAK_URL
const REALM = import.meta.env.VITE_KEYCLOAK_REALM
const CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID

/** Exchange the authorization code for tokens using the stored PKCE verifier. */
export function Callback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { login } = useAuth()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const code = searchParams.get('code')
    if (!code) {
      setError('Missing authorization code')
      return
    }

    const codeVerifier = sessionStorage.getItem('pkce_code_verifier')
    if (!codeVerifier) {
      setError('Missing PKCE verifier — session may have expired')
      return
    }
    sessionStorage.removeItem('pkce_code_verifier')

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      code,
      code_verifier: codeVerifier,
      redirect_uri: `${window.location.origin}/callback`,
    })

    fetch(`${KEYCLOAK_URL}/realms/${REALM}/protocol/openid-connect/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Token exchange failed: ${res.status}`)
        return res.json()
      })
      .then((tokens: Record<string, string>) => {
        login(tokens.access_token)
        navigate('/')
      })
      .catch((err: Error) => setError(err.message))
  }, [searchParams, navigate, login])

  if (error) {
    return (
      <div>
        <h1>Login Error</h1>
        <p>{error}</p>
      </div>
    )
  }

  return <div>Completing sign-in...</div>
}
