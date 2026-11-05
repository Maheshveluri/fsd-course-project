import AcademicSettings from '../models/AcademicSettings.js'
import Student from '../models/Student.js'
import Timetable from '../models/Timetable.js'

const defaultActiveTerms = [
  { academicYear: 1, semester: 1 },
  { academicYear: 2, semester: 3 },
  { academicYear: 3, semester: 5 },
  { academicYear: 4, semester: 7 }
]

function completeActiveTerms(settings) {
  const currentTerms = Array.isArray(settings.activeTerms) ? settings.activeTerms : []
  const termsByYear = new Map(currentTerms.map((term) => [Number(term.academicYear), { academicYear: Number(term.academicYear), semester: Number(term.semester) }]))
  defaultActiveTerms.forEach((term) => {
    if (!termsByYear.has(term.academicYear)) termsByYear.set(term.academicYear, term)
  })
  return [...termsByYear.values()].sort((first, second) => first.academicYear - second.academicYear)
}

export async function getAcademicSettings(request, response) {
  const settings = await AcademicSettings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
  const completedTerms = completeActiveTerms(settings)
  if (JSON.stringify(settings.activeTerms || []) !== JSON.stringify(completedTerms)) {
    settings.activeTerms = completedTerms
    await settings.save()
  }
  return response.json(settings)
}

export async function updateAcademicSettings(request, response) {
  const { activeAcademicYear, activeSemester, activeTerms, firstYearSections, academicSession, semesterStartsAt } = request.body || {}
  const academicYear = Number(activeAcademicYear)
  const semester = Number(activeSemester)
  if (!Number.isInteger(academicYear) || academicYear < 1 || academicYear > 4 || !Number.isInteger(semester) || semester < 1 || semester > 8) {
    return response.status(400).json({ message: 'Academic year must be 1-4 and semester must be 1-8.' })
  }

  const normalizedTerms = Array.isArray(activeTerms) && activeTerms.length
    ? activeTerms.map((term) => ({ academicYear: Number(term.academicYear), semester: Number(term.semester) }))
    : [{ academicYear, semester }]
  if (normalizedTerms.some((term) => !Number.isInteger(term.academicYear) || term.academicYear < 1 || term.academicYear > 4 || !Number.isInteger(term.semester) || term.semester < 1 || term.semester > 8)) {
    return response.status(400).json({ message: 'Each active term must contain an academic year from 1-4 and semester from 1-8.' })
  }
  const primaryTerm = normalizedTerms.find((term) => term.academicYear === academicYear) || normalizedTerms[0]
  const normalizedFirstYearSections = Array.isArray(firstYearSections)
    ? firstYearSections.map((entry) => ({ department: String(entry.department || '').trim().toUpperCase(), sections: Array.isArray(entry.sections) ? entry.sections.map((section) => String(section).trim().toUpperCase()).filter(Boolean) : [] })).filter((entry) => entry.department)
    : []
  const settings = await AcademicSettings.findOneAndUpdate(
    { key: 'default' },
    { activeAcademicYear: primaryTerm.academicYear, activeSemester: primaryTerm.semester, activeTerms: normalizedTerms, firstYearSections: normalizedFirstYearSections, academicSession: String(academicSession || '').trim(), semesterStartsAt: semesterStartsAt || null },
    { new: true, upsert: true, runValidators: true }
  )
  return response.json(settings)
}

export async function listStudents(request, response) {
  const students = await Student.find({ isArchived: { $ne: true } }).select('-password -passwordResetToken -passwordResetExpires').sort({ rollNo: 1 })
  return response.json(students)
}

export async function listAcademicSections(request, response) {
  const settings = await AcademicSettings.findOne({ key: 'default' })
  if (!request.query.semester && String(request.query.allActive).toLowerCase() === 'true') {
    // Current faculty sections come from live student placements. Archived
    // graduates and historical timetable rows must not recreate old sections.
    const currentStudentSections = await Student.find({ isArchived: { $ne: true } }).distinct('section')
    const activeSemesters = new Set((settings?.activeTerms || []).map((term) => Number(term.semester)))
    const currentTimetableSections = await Timetable.find({
      isArchived: false,
      semester: { $in: [...activeSemesters] }
    }).distinct('section')
    const configuredFirstYearSections = (settings?.firstYearSections || []).flatMap((entry) => entry.sections || []).map((section) => String(section).trim().toUpperCase())
    const sections = [...new Set([
      ...currentStudentSections.map((section) => String(section || '').trim().toUpperCase()),
      ...currentTimetableSections.map((section) => String(section || '').trim().toUpperCase()),
      ...configuredFirstYearSections.filter((section) => /^1[A-Z]+\d+$/.test(section))
    ])]
      .filter(Boolean)
      .sort((first, second) => first.localeCompare(second, undefined, { numeric: true }))
    return response.json({ sections })
  }
  const semester = Number(request.query.semester)
  const batchStartYear = Number(request.query.batchStartYear)
  if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    return response.status(400).json({ message: 'Semester must be between 1 and 8.' })
  }
  const students = await Student.find({
    isArchived: { $ne: true },
    ...(Number.isInteger(batchStartYear) ? { admissionYear: batchStartYear } : {})
  }).select('section currentSemester')
  const studentSections = students.map(({ section, currentSemester }) => {
    const match = String(section || '').trim().toUpperCase().match(/^\d+([A-Z]+)(\d+)$/)
    if (Number(currentSemester) < semester) return ''
    if (Number(currentSemester) === semester) return String(section || '').trim().toUpperCase()
    return match ? `${semester}${match[1]}${match[2]}` : ''
  }).filter(Boolean)
  const timetableFilter = { academicYear: Math.ceil(semester / 2), semester, isArchived: false }
  if (Number.isInteger(batchStartYear)) {
    timetableFilter.$or = [{ batchStartYear }, { batchStartYear: null }, { batchStartYear: { $exists: false } }]
  }
  const timetableSections = await Timetable.find(timetableFilter).distinct('section')
  const configuredFirstYearSections = semester <= 2
    ? (settings?.firstYearSections || []).flatMap((entry) => entry.sections || []).map((section) => String(section).trim().toUpperCase())
    : []
  const sections = [...new Set([
    ...studentSections,
    ...timetableSections.map((section) => String(section).trim().toUpperCase()),
    ...configuredFirstYearSections
  ])]
    .filter(Boolean)
    .sort((first, second) => first.localeCompare(second, undefined, { numeric: true }))
  return response.json({ semester, batchStartYear: Number.isInteger(batchStartYear) ? batchStartYear : null, sections })
}

export async function updateStudentPlacement(request, response) {
  const { currentAcademicYear, currentSemester, section } = request.body || {}
  const academicYear = Number(currentAcademicYear)
  const semester = Number(currentSemester)
  if (!Number.isInteger(academicYear) || academicYear < 1 || academicYear > 4 || !Number.isInteger(semester) || semester < 1 || semester > 8) {
    return response.status(400).json({ message: 'Academic year must be 1-4 and semester must be 1-8.' })
  }
  const student = await Student.findByIdAndUpdate(
    request.params.id,
    { currentAcademicYear: academicYear, currentSemester: semester, section: String(section || '').trim().toUpperCase(), isArchived: false, graduatedAt: null },
    { new: true, runValidators: true }
  ).select('-password -passwordResetToken -passwordResetExpires')
  if (!student) return response.status(404).json({ message: 'Student not found.' })
  return response.json(student)
}

export async function promoteStudents(request, response) {
  const settings = await AcademicSettings.findOneAndUpdate({ key: 'default' }, { $setOnInsert: { key: 'default' } }, { new: true, upsert: true, setDefaultsOnInsert: true })
  const activeTerms = completeActiveTerms(settings)
  settings.activeTerms = activeTerms
  const hasGraduatingCohort = activeTerms.some((term) => Number(term.semester) === 8)
  const requestedSections = Array.isArray(request.body?.firstYearSections)
    ? request.body.firstYearSections.map((section) => String(section || '').trim().toUpperCase()).filter((section) => /^1[A-Z]+\d+$/.test(section))
    : []
  if (hasGraduatingCohort && !requestedSections.length) {
    return response.status(400).json({ message: 'Enter the new first-year sections before promoting Semester 8.' })
  }
  const operations = []
  let affectedStudents = 0
  let graduatedStudents = 0
  let studentsWithoutSection = 0
  const nextTerms = []
  const studentChanges = []

  for (const term of activeTerms) {
    const fromYear = Number(term.academicYear)
    const fromSemester = Number(term.semester)
    const toSemester = fromSemester === 8 ? 1 : fromSemester + 1
    const toYear = fromSemester === 8 ? 1 : Math.ceil(toSemester / 2)
    const studentFilter = { isArchived: { $ne: true }, currentAcademicYear: fromYear, currentSemester: fromSemester }
    const cohort = await Student.find(studentFilter)
    affectedStudents += cohort.length
    nextTerms.push({ academicYear: toYear, semester: toSemester })
    for (const student of cohort) {
      const originalSection = String(student.section || '').trim().toUpperCase()
      studentChanges.push({ studentId: String(student._id), currentAcademicYear: fromYear, currentSemester: fromSemester, section: originalSection, isArchived: Boolean(student.isArchived), graduatedAt: student.graduatedAt || null })
      if (fromSemester === 8) {
        graduatedStudents += 1
        operations.push({ updateOne: { filter: { _id: student._id }, update: { $set: { isArchived: true, graduatedAt: new Date() } } } })
        continue
      }
      if (!originalSection) studentsWithoutSection += 1
      const section = originalSection.replace(/^(\d+)([A-Z]+)(\d+)$/, (_, semesterPrefix, department, sectionNumber) => `${Number(semesterPrefix) + 1}${department}${sectionNumber}`)
      operations.push({ updateOne: { filter: { _id: student._id }, update: { $set: { currentAcademicYear: toYear, currentSemester: toSemester, section } } } })
    }
  }
  if (operations.length) await Student.bulkWrite(operations)
  const uniqueTerms = nextTerms
    .filter((term, index, all) => all.findIndex((item) => item.academicYear === term.academicYear) === index)
    .sort((first, second) => first.academicYear - second.academicYear)
  const primaryIndex = activeTerms.findIndex((term) => Number(term.academicYear) === Number(settings.activeAcademicYear) && Number(term.semester) === Number(settings.activeSemester))
  const primaryTerm = nextTerms[primaryIndex] || uniqueTerms[0] || { academicYear: 1, semester: 1 }
  const nextFirstYearSections = hasGraduatingCohort
    ? [
        ...(settings.firstYearSections || []).filter((entry) => entry.department !== 'CSE'),
        { department: 'CSE', sections: requestedSections }
      ]
    : settings.firstYearSections || []
  const nextSettings = await AcademicSettings.findOneAndUpdate(
    { key: 'default' },
    { activeAcademicYear: primaryTerm.academicYear, activeSemester: primaryTerm.semester, activeTerms: uniqueTerms, firstYearSections: nextFirstYearSections, $push: { promotionHistory: { fromAcademicYear: settings.activeAcademicYear, fromSemester: settings.activeSemester, toAcademicYear: primaryTerm.academicYear, toSemester: primaryTerm.semester, studentsPromoted: affectedStudents - graduatedStudents, studentsGraduated: graduatedStudents, previousActiveAcademicYear: settings.activeAcademicYear, previousActiveSemester: settings.activeSemester, previousActiveTerms: activeTerms.map((term) => ({ academicYear: term.academicYear, semester: term.semester })), previousFirstYearSections: settings.firstYearSections || [], studentChanges } } },
    { new: true, runValidators: true }
  )
  return response.json({ message: graduatedStudents ? `All active cohorts advanced. ${graduatedStudents} Semester 8 student(s) graduated and new first-year intake is ready.` : studentsWithoutSection ? `All active cohorts advanced, but ${studentsWithoutSection} student(s) still need an admin-assigned section.` : 'All active cohorts advanced to the next semester.', settings: nextSettings, affectedStudents, graduatedStudents, studentsWithoutSection })
}

export async function undoLastPromotion(request, response) {
  const settings = await AcademicSettings.findOne({ key: 'default' })
  const history = settings?.promotionHistory || []
  const lastPromotion = history[history.length - 1]
  if (!settings || !lastPromotion?.studentChanges?.length) {
    return response.status(400).json({ message: 'There is no reversible promotion history.' })
  }

  const operations = lastPromotion.studentChanges.map((change) => ({
    updateOne: {
      filter: { _id: change.studentId },
      update: { $set: { currentAcademicYear: change.currentAcademicYear, currentSemester: change.currentSemester, section: change.section || '', isArchived: Boolean(change.isArchived), graduatedAt: change.graduatedAt || null } }
    }
  }))
  await Student.bulkWrite(operations)
  settings.activeAcademicYear = lastPromotion.previousActiveAcademicYear || lastPromotion.fromAcademicYear
  settings.activeSemester = lastPromotion.previousActiveSemester || lastPromotion.fromSemester
  settings.activeTerms = lastPromotion.previousActiveTerms?.length ? lastPromotion.previousActiveTerms : settings.activeTerms
  if (lastPromotion.previousFirstYearSections) settings.firstYearSections = lastPromotion.previousFirstYearSections
  settings.promotionHistory = history.slice(0, -1)
  await settings.save()
  return response.json({ message: 'The last promotion was undone. Student semesters, sections, graduation status, and active settings were restored.', settings })
}
