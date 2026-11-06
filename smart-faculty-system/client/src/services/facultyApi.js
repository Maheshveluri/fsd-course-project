const API_URL = 'https://smart-faculty-system-api.onrender.com'
async function request(url, options = {}) {
  const response = await fetch(`${API_URL}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  })

  const text = await response.text()
  const data = text ? JSON.parse(text) : {}

  if (!response.ok) {
    const details = Array.isArray(data.errors) ? ` ${data.errors.join(' ')}` : ''
    throw new Error(`${data.message || 'Request failed'}${details}`)
  }

  return data
}

export function getFaculty() {
  return request('/api/faculty')
}

export function registerStudent({ rollNo, password, email, currentSemester, section }) {
  return request('/api/student/register', {
    method: 'POST',
    body: JSON.stringify({ rollNo, password, email, currentSemester, section })
  })
}

export function loginStudent({ rollNo, password }) {
  return request('/api/student/login', {
    method: 'POST',
    body: JSON.stringify({ rollNo, password })
  })
}

export function getStudentProfile(token) {
  return request('/api/student/me', { headers: { Authorization: `Bearer ${token}` } })
}

export function getStudentSections(semester, token) {
  const query = semester ? `?semester=${encodeURIComponent(semester)}` : ''
  return request(`/api/student/sections${query}`, { headers: { Authorization: `Bearer ${token}` } })
}

export function getAcademicSettings() {
  return request('/api/faculty/academic/settings')
}

export function updateAcademicSettings(settings, token) {
  return request('/api/faculty/academic/settings', { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(settings) })
}

export function promoteStudents({ firstYearSections = [] }, token) {
  return request('/api/faculty/academic/promote', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ firstYearSections })
  })
}

export function undoLastPromotion(token) {
  return request('/api/faculty/academic/promote/undo', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  })
}

export function getAdminStudents(token) {
  return request('/api/faculty/academic/students', { headers: { Authorization: `Bearer ${token}` } })
}

export async function downloadTimetableExport(token) {
  const response = await fetch(`${API_URL}/api/faculty/timetable/export.xlsx`, { headers: { Authorization: `Bearer ${token}` } })
  if (!response.ok) throw new Error('Unable to download the timetable Excel file.')
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'faculty-timetable-history.xlsx'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function getAcademicSections({ semester, batchStartYear }, token) {
  const params = new URLSearchParams()
  if (semester) params.set('semester', semester)
  else params.set('allActive', 'true')
  if (batchStartYear) params.set('batchStartYear', batchStartYear)
  return request(`/api/faculty/academic/sections?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
}

export function updateStudentPlacement(id, placement, token) {
  return request(`/api/faculty/academic/students/${id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(placement) })
}

export function getTimetable({ academicYear, semester, department, section, batchStartYear }) {
  const params = new URLSearchParams({ academicYear: String(academicYear), semester: String(semester) })
  if (department) params.set('department', department)
  if (section) params.set('section', section)
  if (batchStartYear) params.set('batchStartYear', batchStartYear)
  return request(`/api/faculty/timetable?${params.toString()}`)
}

export function getTimetableTerms() {
  return request('/api/faculty/timetable/terms')
}

export function registerFaculty({ facultyId, password, email }) {
  return request('/api/faculty/register', {
    method: 'POST',
    body: JSON.stringify({ facultyId, password, email })
  })
}

export function requestPasswordReset(type, id) {
  const path = type === 'student' ? '/api/student/forgot-password' : '/api/faculty/forgot-password'
  return request(path, { method: 'POST', body: JSON.stringify({ type, id }) })
}

export function resetPassword(type, token, password) {
  const path = type === 'student' ? '/api/student/reset-password' : '/api/faculty/reset-password'
  return request(path, { method: 'POST', body: JSON.stringify({ type, token, password }) })
}

export function loginFaculty({ facultyId, password }) {
  return request('/api/faculty/login', {
    method: 'POST',
    body: JSON.stringify({ facultyId, password })
  })
}

export function registerAdmin({ username, password }) {
  return request('/api/faculty/admin/register', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  })
}

export function loginAdmin({ username, password }) {
  return request('/api/faculty/admin/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  })
}

export function createFaculty(faculty, token) {
  return request('/api/faculty', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(faculty)
  })
}

export function deleteFaculty(id, token) {
  return request(`/api/faculty/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  })
}

export function updateFacultyStatus(id, currentStatus, availabilityDate, availabilityStartTime, availabilityEndTime, reason, token) {
  return request(`/api/faculty/${id}/status`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentStatus, availabilityDate, availabilityStartTime, availabilityEndTime, reason })
  })
}

export function clearMyAvailability(token) {
  return request('/api/faculty/me/availability', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
  })
}

export function updateFacultyLocation(id, currentLocation, token) {
  return request(`/api/faculty/${id}/location`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentLocation })
  })
}

export function updateFacultyReason(id, reason, token) {
  return request(`/api/faculty/${id}/reason`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason })
  })
}

export function updateFacultyTimetable(id, timetable) {
  return request(`/api/faculty/${id}/timetable`, {
    method: 'PUT',
    body: JSON.stringify({ timetable })
  })
}

export function importTimetableWorkbook(fileName, fileBase64, token) {
  return request('/api/faculty/timetable/import', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ fileName, fileBase64 })
  })
}

export function getTimetableImportHistory(token) {
  return request('/api/faculty/timetable/imports', { headers: { Authorization: `Bearer ${token}` } })
}

export function updateMyTimetable(timetable, target, token) {
  return request('/api/faculty/me/timetable', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ timetable, ...target })
  })
}
