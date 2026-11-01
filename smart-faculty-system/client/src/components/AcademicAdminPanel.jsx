import { useEffect, useState } from 'react'
import { getAcademicSettings, getAdminStudents, promoteStudents, updateAcademicSettings, updateStudentPlacement } from '../services/facultyApi.js'

export default function AcademicAdminPanel({ adminUser }) {
  const [settings, setSettings] = useState(null)
  const [students, setStudents] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    try {
      const [academicSettings, studentList] = await Promise.all([getAcademicSettings(), getAdminStudents(adminUser.token)])
      setSettings(academicSettings)
      setStudents(studentList)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  useEffect(() => { load() }, [adminUser.token])

  async function saveSettings(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const updated = await updateAcademicSettings(settings, adminUser.token)
      setSettings(updated)
      setMessage('Active academic semester saved.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handlePromotion() {
    if (!window.confirm(`Promote students from Year ${settings.activeAcademicYear}, Semester ${settings.activeSemester}?`)) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const result = await promoteStudents(adminUser.token)
      setSettings(result.settings)
      await load()
      setMessage(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveStudent(student, event) {
    event.preventDefault()
    try {
      const updated = await updateStudentPlacement(student._id, student, adminUser.token)
      setStudents((current) => current.map((item) => item._id === updated._id ? updated : item))
      setMessage(`${updated.rollNo} placement saved.`)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (!settings) return <section className="create-faculty-form"><p>Loading academic controls...</p></section>

  return <section className="create-faculty-form academic-admin-panel">
    <p className="eyebrow">Academic administration</p>
    <h3>Semester and cohort controls</h3>
    <p className="section-description">Students default to the active semester for their year. Every year supports both semesters: Year 1 (1/2), Year 2 (3/4), Year 3 (5/6), and Year 4 (7/8). Timetables from other semesters remain available as historical records.</p>
    <form onSubmit={saveSettings}>
      <div className="form-row">
        <label>Active academic year<select value={settings.activeAcademicYear} onChange={(event) => setSettings({ ...settings, activeAcademicYear: Number(event.target.value) })}>{[1, 2, 3, 4].map((year) => <option key={year} value={year}>Year {year}</option>)}</select></label>
        <label>Active semester<select value={settings.activeSemester} onChange={(event) => setSettings({ ...settings, activeSemester: Number(event.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => <option key={semester} value={semester}>Semester {semester}</option>)}</select></label>
        <label>Academic session<input value={settings.academicSession || ''} onChange={(event) => setSettings({ ...settings, academicSession: event.target.value })} placeholder="2026-27" /></label>
      </div>
      <h4>Active semester for each B.Tech year</h4>
      <div className="form-row">{(settings.activeTerms || []).map((term, index) => <label key={term.academicYear}>Year {term.academicYear} semester<select value={term.semester} onChange={(event) => setSettings({ ...settings, activeTerms: settings.activeTerms.map((current, currentIndex) => currentIndex === index ? { ...current, semester: Number(event.target.value) } : current) })}>{[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => <option key={semester} value={semester}>Semester {semester}</option>)}</select><input type="number" min="2000" max="2100" value={term.batchStartYear || ''} onChange={(event) => setSettings({ ...settings, activeTerms: settings.activeTerms.map((current, currentIndex) => currentIndex === index ? { ...current, batchStartYear: Number(event.target.value) || null } : current) })} placeholder="Cohort start year" /></label>)}</div>
      <div className="form-footer"><button type="submit" disabled={saving}>Save active semester</button><button type="button" className="secondary-action" disabled={saving} onClick={handlePromotion}>Promote current cohort</button></div>
    </form>
    {message && <p className="success-message">{message}</p>}
    {error && <p className="message message--error">{error}</p>}
    <h4>Student academic placements</h4>
    <div className="imported-timetable-scroll"><table><thead><tr><th>Roll no</th><th>Department</th><th>Year</th><th>Semester</th><th>Section</th><th>Save</th></tr></thead><tbody>{students.map((student) => <tr key={student._id}><td>{student.rollNo}</td><td>{student.department}</td><td><select value={student.currentAcademicYear} onChange={(event) => setStudents((current) => current.map((item) => item._id === student._id ? { ...item, currentAcademicYear: Number(event.target.value) } : item))}>{[1, 2, 3, 4].map((year) => <option key={year} value={year}>{year}</option>)}</select></td><td><select value={student.currentSemester} onChange={(event) => setStudents((current) => current.map((item) => item._id === student._id ? { ...item, currentSemester: Number(event.target.value) } : item))}>{[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => <option key={semester} value={semester}>{semester}</option>)}</select></td><td><input value={student.section || ''} onChange={(event) => setStudents((current) => current.map((item) => item._id === student._id ? { ...item, section: event.target.value.toUpperCase() } : item))} placeholder="1CSE1" /></td><td><button type="button" onClick={(event) => saveStudent(student, event)}>Save</button></td></tr>)}</tbody></table></div>
  </section>
}
