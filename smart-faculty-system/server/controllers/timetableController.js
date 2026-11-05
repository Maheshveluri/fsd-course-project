import AcademicSettings from '../models/AcademicSettings.js'
import Faculty from '../models/Faculty.js'
import Timetable from '../models/Timetable.js'

const romanToNumber = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8 }

export function semesterNumber(value) {
  const text = String(value || '').trim().toUpperCase()
  return Number(text) || romanToNumber[text] || 0
}

function normalizeDepartment(value) {
  const department = String(value || '').trim().toUpperCase()
  return department === 'CS' ? 'CSE' : department
}

export async function migrateLegacyTimetables() {
  const members = await Faculty.find()
  const operations = []
  for (const member of members) {
    for (const entry of member.timetable || []) {
      const semester = semesterNumber(entry.semester)
      if (!semester) continue
      const academicYear = Math.ceil(semester / 2)
      operations.push({
        updateOne: {
          filter: { facultyId: member.facultyId, academicYear, semester, department: String(member.teachingDepartment || member.department).toUpperCase(), section: String(entry.section || '').toUpperCase(), day: entry.day, slot: entry.slot, subject: entry.subject },
          update: { $set: { facultyName: member.name, block: entry.block || '', sharedFaculty: entry.sharedFaculty || '', room: entry.room || '' } },
          upsert: true
        }
      })
    }
  }
  if (operations.length) await Timetable.bulkWrite(operations)
}

export async function getTimetable(request, response) {
  const settings = await AcademicSettings.findOne({ key: 'default' })
  const academicYear = Number(request.query.academicYear || settings?.activeAcademicYear || 1)
  const semester = Number(request.query.semester || settings?.activeSemester || 1)
  const filter = { academicYear, semester, isArchived: false }
  if (request.query.department) filter.department = normalizeDepartment(request.query.department)
  if (request.query.section) filter.section = String(request.query.section).trim().toUpperCase()
  if (request.query.batchStartYear) {
    const batchStartYear = Number(request.query.batchStartYear)
    filter.$or = [
      { batchStartYear },
      { batchStartYear: null },
      { batchStartYear: { $exists: false } }
    ]
  }
  const entries = await Timetable.find(filter).sort({ day: 1, slot: 1, subject: 1 })
  return response.json({ academicYear, semester, entries })
}

export function isActiveTerm(settings, academicYear, semester, batchStartYear) {
  const terms = settings?.activeTerms?.length ? settings.activeTerms : [{ academicYear: settings?.activeAcademicYear || 1, semester: settings?.activeSemester || 1 }]
  return terms.some((term) => Number(term.academicYear) === Number(academicYear) && Number(term.semester) === Number(semester))
}

export async function getTimetableTerms(request, response) {
  const terms = await Timetable.aggregate([
    { $match: { isArchived: false } },
    { $group: { _id: { academicYear: '$academicYear', semester: '$semester', department: '$department', section: '$section' } } },
    { $sort: { '_id.academicYear': 1, '_id.semester': 1, '_id.department': 1, '_id.section': 1 } }
  ])
  return response.json(terms.map(({ _id }) => _id))
}
