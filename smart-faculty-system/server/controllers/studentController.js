import Student, { parseRollNo } from '../models/Student.js'
import AcademicSettings from '../models/AcademicSettings.js'
import { createToken } from '../middleware/facultyAuth.js'

function getAutomaticPlacement(student, settings) {
  const admissionYear = Number(student.admissionYear || (student.year < 100 ? 2000 + student.year : student.year))
  const academicYear = Math.max(1, Math.min(4, new Date().getFullYear() - admissionYear + 1))
  const activeTerm = settings?.activeTerms?.find((term) => term.academicYear === academicYear)
  return {
    admissionYear,
    graduationYear: admissionYear + 4,
    currentAcademicYear: academicYear,
    currentSemester: activeTerm?.semester || academicYear * 2 - 1
  }
}

export async function registerStudent(request, response) {
  try {
    const { rollNo, password, email, currentSemester, section } = request.body || {}
    const parsed = parseRollNo(rollNo)

    if (!parsed) {
      return response.status(400).json({ message: 'Roll number must be in format B24CS269 or B24CSM269' })
    }

    if (!password || String(password).trim().length < 4) {
      return response.status(400).json({ message: 'Password must be at least 4 characters long' })
    }

    const normalizedEmail = String(email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return response.status(400).json({ message: 'A valid email address is required' })
    }
    const selectedSemester = Number(currentSemester)
    const currentAcademicYear = Math.ceil(selectedSemester / 2)
    const normalizedDepartment = parsed.department === 'CS' ? 'CSE' : parsed.department
    if (!Number.isInteger(selectedSemester) || selectedSemester < 1 || selectedSemester > 8) {
      return response.status(400).json({ message: 'Select a valid semester from 1 to 8.' })
    }
    const normalizedSection = String(section || '').trim().toUpperCase()
    const sectionPattern = new RegExp(`^${selectedSemester}${normalizedDepartment}\\d+$`)
    if (!sectionPattern.test(normalizedSection)) {
      return response.status(400).json({ message: `Section must match Semester ${selectedSemester} ${normalizedDepartment}, for example ${selectedSemester}${normalizedDepartment}1.` })
    }

    const existingStudent = await Student.findOne({ rollNo: parsed.rollNo })
    if (existingStudent) {
      return response.status(409).json({ message: 'Student already exists' })
    }

    const settings = await AcademicSettings.findOne({ key: 'default' })
    if (selectedSemester === 1) {
      const configuredSections = settings?.firstYearSections?.find((entry) => entry.department === normalizedDepartment)?.sections || []
      if (!configuredSections.length) {
        return response.status(400).json({ message: `First-year ${normalizedDepartment} sections have not been configured by the administrator yet.` })
      }
      if (!configuredSections.includes(normalizedSection)) {
        return response.status(400).json({ message: `Select one of the configured ${normalizedDepartment} first-year sections.` })
      }
    }
    const student = await Student.create({
      rollNo: parsed.rollNo,
      password: String(password).trim(),
      email: normalizedEmail,
      batch: parsed.batch,
      year: parsed.year,
      admissionYear: 2000 + parsed.year,
      graduationYear: 2004 + parsed.year,
      department: normalizedDepartment,
      studentNumber: parsed.studentNumber,
      currentAcademicYear,
      currentSemester: selectedSemester,
      section: normalizedSection
    })

    return response.status(201).json({
      _id: student._id,
      rollNo: student.rollNo,
      batch: student.batch,
      year: student.year,
      admissionYear: student.admissionYear || 2000 + student.year,
      graduationYear: student.graduationYear || 2004 + student.year,
      currentAcademicYear: student.currentAcademicYear,
      currentSemester: student.currentSemester,
      section: student.section,
      department: student.department,
      token: createToken('student', student.rollNo)
    })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'Student already exists' })
    }

    return response.status(500).json({ message: 'Server error' })
  }
}

export async function loginStudent(request, response) {
  try {
    const { rollNo, password } = request.body || {}
    const parsed = parseRollNo(rollNo)

    if (!parsed) {
      return response.status(400).json({ message: 'Roll number must be in format B24CS269 or B24CSM269' })
    }

    if (!password || String(password).trim().length < 4) {
      return response.status(400).json({ message: 'Password is required' })
    }

    const student = await Student.findOne({
      rollNo: parsed.rollNo,
      password: String(password).trim()
    })

    if (!student) {
      return response.status(401).json({ message: 'Invalid roll number or password' })
    }

    const settings = await AcademicSettings.findOne({ key: 'default' })
    const placement = getAutomaticPlacement(student, settings)
    if (!student.isArchived && (student.currentAcademicYear !== placement.currentAcademicYear || student.currentSemester !== placement.currentSemester || student.admissionYear !== placement.admissionYear)) {
      await Student.updateOne({ _id: student._id }, { $set: placement })
    }

    return response.json({
      _id: student._id,
      rollNo: student.rollNo,
      batch: student.batch,
      year: student.year,
      admissionYear: placement.admissionYear,
      graduationYear: placement.graduationYear,
      currentAcademicYear: placement.currentAcademicYear,
      currentSemester: placement.currentSemester,
      section: student.section,
      department: student.department,
      token: createToken('student', student.rollNo)
    })
  } catch (error) {
    return response.status(500).json({ message: 'Server error' })
  }
}

export async function getStudentProfile(request, response) {
  const student = await Student.findOne({ rollNo: request.auth.rollNo }).select('-password -passwordResetToken -passwordResetExpires')
  if (!student || student.isArchived) return response.status(404).json({ message: 'Student profile not found or archived.' })
  return response.json({
    _id: student._id,
    rollNo: student.rollNo,
    batch: student.batch,
    year: student.year,
    admissionYear: student.admissionYear,
    graduationYear: student.graduationYear,
    currentAcademicYear: student.currentAcademicYear,
    currentSemester: student.currentSemester,
    section: student.section,
    department: student.department
  })
}

export async function getStudentSections(request, response) {
  const student = await Student.findOne({ rollNo: request.auth.rollNo, isArchived: { $ne: true } }).select('department admissionYear')
  if (!student) return response.status(404).json({ message: 'Student profile not found or archived.' })

  const hasSemester = request.query.semester !== undefined && request.query.semester !== ''
  const semester = Number(request.query.semester)
  if (hasSemester && (!Number.isInteger(semester) || semester < 1 || semester > 8)) {
    return response.status(400).json({ message: 'Semester must be between 1 and 8.' })
  }

  const students = await Student.find({
    isArchived: { $ne: true },
    department: student.department
  }).select('section currentSemester')
  if (!hasSemester) {
    const sections = [...new Set(students.map(({ section }) => String(section || '').trim().toUpperCase()).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second, undefined, { numeric: true }))
    return response.json({ sections })
  }
  const sections = [...new Set(students.map(({ section, currentSemester }) => {
    const normalizedSection = String(section || '').trim().toUpperCase()
    const match = normalizedSection.match(/^\d+([A-Z]+)(\d+)$/)
    if (currentSemester < semester) return ''
    if (currentSemester === semester) return normalizedSection
    return match ? `${semester}${match[1]}${match[2]}` : ''
  }).filter(Boolean))].sort((first, second) => first.localeCompare(second, undefined, { numeric: true }))

  return response.json({ semester, sections })
}
