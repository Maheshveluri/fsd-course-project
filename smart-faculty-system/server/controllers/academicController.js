import AcademicSettings from '../models/AcademicSettings.js'
import Student from '../models/Student.js'

export async function getAcademicSettings(request, response) {
  const settings = await AcademicSettings.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  )
  if (!settings.activeTerms?.length) {
    settings.activeTerms = [
      { academicYear: 1, semester: 1 },
      { academicYear: 2, semester: 3 },
      { academicYear: 3, semester: 5 },
      { academicYear: 4, semester: 7 }
    ]
    await settings.save()
  }
  return response.json(settings)
}

export async function updateAcademicSettings(request, response) {
  const { activeAcademicYear, activeSemester, activeTerms, academicSession, semesterStartsAt } = request.body || {}
  const academicYear = Number(activeAcademicYear)
  const semester = Number(activeSemester)
  if (!Number.isInteger(academicYear) || academicYear < 1 || academicYear > 4 || !Number.isInteger(semester) || semester < 1 || semester > 8) {
    return response.status(400).json({ message: 'Academic year must be 1-4 and semester must be 1-8.' })
  }

  const normalizedTerms = Array.isArray(activeTerms) && activeTerms.length
    ? activeTerms.map((term) => ({ academicYear: Number(term.academicYear), semester: Number(term.semester), batchStartYear: term.batchStartYear ? Number(term.batchStartYear) : null }))
    : [{ academicYear, semester }]
  if (normalizedTerms.some((term) => !Number.isInteger(term.academicYear) || term.academicYear < 1 || term.academicYear > 4 || !Number.isInteger(term.semester) || term.semester < 1 || term.semester > 8)) {
    return response.status(400).json({ message: 'Each active term must contain an academic year from 1-4 and semester from 1-8.' })
  }
  const primaryTerm = normalizedTerms.find((term) => term.academicYear === academicYear) || normalizedTerms[0]
  const settings = await AcademicSettings.findOneAndUpdate(
    { key: 'default' },
    { activeAcademicYear: primaryTerm.academicYear, activeSemester: primaryTerm.semester, activeTerms: normalizedTerms, academicSession: String(academicSession || '').trim(), semesterStartsAt: semesterStartsAt || null },
    { new: true, upsert: true, runValidators: true }
  )
  return response.json(settings)
}

export async function listStudents(request, response) {
  const students = await Student.find({ isArchived: { $ne: true } }).select('-password -passwordResetToken -passwordResetExpires').sort({ rollNo: 1 })
  return response.json(students)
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
  const fromYear = settings.activeAcademicYear
  const fromSemester = settings.activeSemester
  const toSemester = fromSemester === 8 ? 1 : fromSemester + 1
  const toYear = fromSemester === 8 ? 1 : Math.ceil(toSemester / 2)

  const cohort = await Student.find({ isArchived: { $ne: true }, currentAcademicYear: fromYear, currentSemester: fromSemester })
  const operations = cohort.map((student) => {
    if (fromSemester === 8) {
      return { updateOne: { filter: { _id: student._id }, update: { $set: { isArchived: true, graduatedAt: new Date() } } } }
    }
    const section = String(student.section || '').trim().toUpperCase().replace(/^(\d+)([A-Z]+)(\d+)$/, (_, semesterPrefix, department, sectionNumber) => `${Number(semesterPrefix) + 1}${department}${sectionNumber}`)
    return { updateOne: { filter: { _id: student._id }, update: { $set: { currentAcademicYear: toYear, currentSemester: toSemester, section } } } }
  })
  if (operations.length) await Student.bulkWrite(operations)
  const affectedStudents = cohort.length
  const nextSettings = await AcademicSettings.findOneAndUpdate(
    { key: 'default' },
    { activeAcademicYear: toYear, activeSemester: toSemester, $push: { promotionHistory: { fromAcademicYear: fromYear, fromSemester, toAcademicYear: toYear, toSemester, studentsPromoted: fromSemester === 8 ? 0 : affectedStudents, studentsGraduated: fromSemester === 8 ? affectedStudents : 0 } } },
    { new: true, runValidators: true }
  )
  return response.json({ message: fromSemester === 8 ? 'Final-year students archived and semester reset to 1.' : 'Students promoted to the next semester.', settings: nextSettings, affectedStudents })
}
