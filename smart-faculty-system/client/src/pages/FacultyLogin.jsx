import { useState } from 'react'
import { loginFaculty, requestPasswordReset } from '../services/facultyApi.js'

export default function FacultyLogin({ onLogin }) {
  const [facultyId, setFacultyId] = useState('')
  const [password, setPassword] = useState('')
  const [forgot, setForgot] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const cleanedFacultyId = facultyId.trim()

    if (!cleanedFacultyId) {
      setError('Faculty ID is required')
      return
    }

    if (!password.trim() || password.trim().length < 4) {
      setError('Password must be at least 4 characters')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await loginFaculty({
        facultyId: cleanedFacultyId,
        password: password.trim()
      })

      onLogin(response)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleForgot(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await requestPasswordReset('faculty', facultyId)
      setError(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="page-section login-section">
      <div className="login-panel">
        <h2>{forgot ? 'Reset faculty password' : 'Faculty login'}</h2>
        <p className="section-description">{forgot ? 'We will email a reset link to the address registered with this faculty ID.' : 'Use the faculty ID and password provided by the administrator.'}</p>

        <form className="login-form" onSubmit={forgot ? handleForgot : handleSubmit}>
          <label>
            Faculty ID
            <input
              type="text"
              value={facultyId}
              onChange={(event) => setFacultyId(event.target.value)}
              placeholder="FAC-CSE-011"
              required
            />
          </label>

          {!forgot && <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
          </label>}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Please wait...' : forgot ? 'Send reset link' : 'Login'}
          </button>

          {error && <p className={error.startsWith('If the account') ? 'success-message' : 'message message--error'}>{error}</p>}
        </form>
        <button type="button" className="text-action" onClick={() => { setForgot(!forgot); setError('') }}>{forgot ? 'Back to login' : 'Forgot password?'}</button>
      </div>
    </section>
  )
}
