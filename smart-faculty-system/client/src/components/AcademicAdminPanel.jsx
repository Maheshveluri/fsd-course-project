import { useEffect, useState } from 'react'
import { downloadTimetableExport, getAcademicSettings, getAdminStudents, promoteStudents, undoLastPromotion, updateAcademicSettings, updateStudentPlacement } from '../services/facultyApi.js'

export default function AcademicAdminPanel({ adminUser }) {
  const [settings, setSettings] = useState(null)
  const [students, setStudents] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function sessionForSemester(semester) {
    const academicYear = Math.ceil(Number(semester) / 2)
    const startYear = new Date().getFullYear() - academicYear + 1
    return `${startYear}-${startYear + 4}`
  }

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

  async function saveFirstYearSections() {
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const updated = await updateAcademicSettings(settings, adminUser.token)
      setSettings(updated)
      setMessage('CSE first-year sections saved.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handlePromotion() {
    const hasGraduatingCohort = (settings.activeTerms || []).some((term) => Number(term.semester) === 8)
    let firstYearSections = settings.firstYearSections?.find((item) => item.department === 'CSE')?.sections || []
    if (hasGraduatingCohort) {
      const sectionInput = window.prompt('Semester 8 is graduating. Enter the new first-year CSE sections, separated by commas:', firstYearSections.join(', '))
      if (sectionInput === null) return
      firstYearSections = sectionInput.split(',').map((section) => section.trim().toUpperCase()).filter(Boolean)
    }
    if (!window.confirm('Promote all currently active cohorts together?')) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const result = await promoteStudents({ firstYearSections }, adminUser.token)
      setSettings(result.settings)
      await load()
      setMessage(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleUndoPromotion() {
    if (!window.confirm('Undo the most recent promotion and restore the previous student placements?')) return
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const result = await undoLastPromotion(adminUser.token)
      setSettings(result.settings)
      await load()
      setMessage(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleTimetableDownload() {
    try {
      await downloadTimetableExport(adminUser.token)
    } catch (requestError) {
      setError(requestError.message)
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
    <h3>Promotion controls</h3>
    <p className="section-description">One promotion advances every active cohort together: Year 1, Year 2, Year 3, and Year 4. Timetables from other semesters remain available as historical records.</p>
    <form onSubmit={(event) => event.preventDefault()} style={{ display: 'none' }}>
      <div className="form-row">
        <label>Semester to manage<select value={settings.activeSemester} onChange={(event) => { const semester = Number(event.target.value); setSettings({ ...settings, activeAcademicYear: Math.ceil(semester / 2), activeSemester: semester, academicSession: sessionForSemester(semester) }) }}>{[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => <option key={semester} value={semester}>Semester {semester} · Year {Math.ceil(semester / 2)}</option>)}</select></label>
        <label>Academic session<input value={sessionForSemester(settings.activeSemester)} readOnly /></label>
      </div>
    <div className="form-footer"><button type="submit" disabled={saving}>Save active semester</button><button type="button" className="secondary-action" disabled={saving} onClick={handlePromotion}>Promote all active cohorts</button><button type="button" className="secondary-action" disabled={saving} onClick={handleUndoPromotion}>Undo last promotion</button></div>
    </form>
    <div className="form-footer"><button type="button" className="secondary-action" disabled={saving} onClick={handlePromotion}>Promote all active cohorts</button><button type="button" className="secondary-action" disabled={saving} onClick={handleUndoPromotion}>Undo last promotion</button></div>
    <h4>New first-year CSE section configuration</h4>
    <p className="section-description">Enter comma-separated CSE sections. Example: <code>1CSE1, 1CSE2, 1CSE3</code>. These choices are shown during first-year student registration.</p>
    <div className="form-row">
      <label>CSE sections
        <input
          value={settings.firstYearSections?.find((item) => item.department === 'CSE')?.sections?.join(', ') || ''}
          placeholder="1CSE1, 1CSE2, 1CSE3"
          onChange={(event) => setSettings({
            ...settings,
            firstYearSections: [
              ...(settings.firstYearSections || []).filter((item) => item.department !== 'CSE'),
              {
                department: 'CSE',
                sections: event.target.value.split(',').map((section) => section.trim().toUpperCase()).filter(Boolean),
              },
            ],
          })}
        />
      </label>
    </div>
    <div className="form-footer">
      <button type="button" disabled={saving} onClick={saveFirstYearSections}>
        {saving ? 'Saving...' : 'Save CSE sections'}
      </button>
      <button type="button" className="secondary-action" onClick={handleTimetableDownload}>
        Download timetable history Excel
      </button>
    </div>
    {message && <p className="success-message">{message}</p>}
    {error && <p className="message message--error">{error}</p>}
    <h4>Student academic placements</h4>
    <div className="imported-timetable-scroll"><table><thead><tr><th>Roll no</th><th>Department</th><th>Year</th><th>Semester</th><th>Section</th><th>Save</th></tr></thead><tbody>{students.map((student) => <tr key={student._id}><td>{student.rollNo}</td><td>{student.department}</td><td><select value={student.currentAcademicYear} onChange={(event) => setStudents((current) => current.map((item) => item._id === student._id ? { ...item, currentAcademicYear: Number(event.target.value) } : item))}>{[1, 2, 3, 4].map((year) => <option key={year} value={year}>{year}</option>)}</select></td><td><select value={student.currentSemester} onChange={(event) => setStudents((current) => current.map((item) => item._id === student._id ? { ...item, currentSemester: Number(event.target.value) } : item))}>{[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => <option key={semester} value={semester}>{semester}</option>)}</select></td><td><input value={student.section || ''} onChange={(event) => setStudents((current) => current.map((item) => item._id === student._id ? { ...item, section: event.target.value.toUpperCase() } : item))} placeholder="1CSE1" /></td><td><button type="button" onClick={(event) => saveStudent(student, event)}>Save</button></td></tr>)}</tbody></table></div>
  </section>
}
