const KEYCLOAK_URL = import.meta.env.VITE_KEYCLOAK_URL
const REALM = import.meta.env.VITE_KEYCLOAK_REALM
const CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID

function base64url(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

/** Redirect the user to Keycloak's authorize endpoint using PKCE. */
async function startPKCELogin(): Promise<void> {
  const verifierBytes = crypto.getRandomValues(new Uint8Array(32))
  const codeVerifier = base64url(verifierBytes.buffer)
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(codeVerifier),
  )
  const codeChallenge = base64url(digest)

  sessionStorage.setItem('pkce_code_verifier', codeVerifier)

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: `${window.location.origin}/callback`,
    scope: 'openid profile email',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  })

  window.location.href =
    `${KEYCLOAK_URL}/realms/${REALM}/protocol/openid-connect/auth?${params}`
}

export function Login() {
  return (
    <div>
      <h1>Sign In</h1>
      <button onClick={startPKCELogin}>Sign in with Keycloak</button>
    </div>
  )
}
