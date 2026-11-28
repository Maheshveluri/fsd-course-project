import { useEffect, useState } from 'react'
import { getAcademicSettings, loginStudent, registerStudent, requestPasswordReset } from '../services/facultyApi.js'

export default function StudentLogin({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [rollNo, setRollNo] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState('')
  const [currentSemester, setCurrentSemester] = useState('')
  const [section, setSection] = useState('')
  const [firstYearSections, setFirstYearSections] = useState([])
  useEffect(() => {
    getAcademicSettings().then((settings) => setFirstYearSections(settings.firstYearSections || [])).catch(() => setFirstYearSections([]))
  }, [])
  const [forgot, setForgot] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const departments = ['CSE', 'CSM', 'CSD', 'ECE', 'EEE', 'ME', 'CE', 'IT']

  function normalizeRollNo(value) {
    return value.trim().toUpperCase()
  }

  function handleRollNoChange(value) {
    const normalized = normalizeRollNo(value)
    setRollNo(normalized)
    const match = normalized.match(/^([A-Z])\d{2}(CSM|CS)\d{3}$/)
    setDepartment(match ? (match[2] === 'CS' ? 'CSE' : match[2]) : '')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const cleanedRollNo = normalizeRollNo(rollNo)

    if (!/^([A-Z])(\d{2})(CSM|CS)(\d{3})$/.test(cleanedRollNo)) {
      setError('Roll number must be in format B24CS269 or B24CSM269')
      return
    }

    if (mode === 'register') {
      const rollMatch = cleanedRollNo.match(/^([A-Z])\d{2}(CSM|CS)\d{3}$/)
      const rollDepartment = rollMatch ? (rollMatch[2] === 'CS' ? 'CSE' : rollMatch[2]) : ''
      const selectedSemester = Number(currentSemester)
      if (!selectedSemester || !new RegExp(`^${selectedSemester}${rollDepartment}\\d+$`).test(section.toUpperCase())) {
        setError(`Section must match the selected semester, for example ${selectedSemester || '5'}${rollDepartment || 'CSE'}1`)
        return
      }
    }

    if (!password.trim() || password.trim().length < 4) {
      setError('Password must be at least 4 characters')
      return
    }

    setLoading(true)
    setError('')

    try {
      const request = mode === 'register' ? registerStudent : loginStudent
      const response = await request({ rollNo: cleanedRollNo, password: password.trim(), email, currentSemester, section })

      onLogin({
        studentName: response.rollNo,
        studentId: response.rollNo,
        rollNo: response.rollNo,
        batch: response.batch,
        year: response.year,
        department: response.department
        , admissionYear: response.admissionYear
        , graduationYear: response.graduationYear
        , currentAcademicYear: response.currentAcademicYear
        , currentSemester: response.currentSemester
        , section: response.section
        , token: response.token
      })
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
      const result = await requestPasswordReset('student', normalizeRollNo(rollNo))
      setError(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="page-section">
      <div className="login-panel">
        <p className="eyebrow">Student access</p>
        <h2>{forgot ? 'Reset student password' : mode === 'login' ? 'Student login' : 'Create student account'}</h2>
        <p className="section-description">{forgot ? 'We will email a reset link to the address registered with this roll number.' : 'Use your roll number and password to access faculty details.'}</p>

        {!forgot && <div className="auth-toggle">
          <button type="button" className={mode === 'login' ? 'toggle-button toggle-button--active' : 'toggle-button'} onClick={() => setMode('login')}>Login</button>
          <button type="button" className={mode === 'register' ? 'toggle-button toggle-button--active' : 'toggle-button'} onClick={() => setMode('register')}>Register</button>
        </div>}

        <form className="login-form" onSubmit={forgot ? handleForgot : handleSubmit}>
          {!forgot && mode === 'register' && <label>
            Email address
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />
          </label>}

          {!forgot && mode === 'register' && <>
            <label>
              Current semester
              <select value={currentSemester} onChange={(event) => setCurrentSemester(event.target.value)} required>
                <option value="">Select current semester</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => <option key={semester} value={semester}>Semester {semester} · Year {Math.ceil(semester / 2)}</option>)}
              </select>
            </label>
            <label>
              Branch
              <select value={department} onChange={(event) => setDepartment(event.target.value)} required>
                <option value="">Select branch</option>
                {departments.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <label>
              Section
              {currentSemester === '1' && firstYearSections.find((entry) => entry.department === department)?.sections?.length
                ? <select value={section} onChange={(event) => setSection(event.target.value)} required><option value="">Select section</option>{(firstYearSections.find((entry) => entry.department === department)?.sections || []).map((option) => <option key={option} value={option}>{option}</option>)}</select>
                : <input value={section} onChange={(event) => setSection(event.target.value.toUpperCase())} placeholder={`${currentSemester || '5'}${department || 'CSE'}1`} required />}
            </label>
          </>}

          <label>
            Roll number
            <input
              value={rollNo}
              onChange={(event) => handleRollNoChange(event.target.value)}
              placeholder="B24CS269 or B24CSM269"
              autoCapitalize="characters"
            />
          </label>

          {!forgot && <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
            />
          </label>}

          {error && <p className={error.startsWith('If the account') ? 'success-message' : 'message message--error'}>{error}</p>}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Please wait...' : forgot ? 'Send reset link' : mode === 'login' ? 'Login' : 'Register'}
          </button>
        </form>
        {mode === 'login' && <button type="button" className="text-action" onClick={() => { setForgot(!forgot); setError('') }}>{forgot ? 'Back to login' : 'Forgot password?'}</button>}
      </div>
    </section>
  )
}
