import Student, { parseRollNo } from '../models/Student.js'
import AcademicSettings from '../models/AcademicSettings.js'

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
    const { rollNo, password, email, academicLevel, academicYear, department } = request.body || {}
    const parsed = parseRollNo(rollNo)

    if (!parsed) {
      return response.status(400).json({ message: 'Roll number must be in format B24CS269' })
    }

    if (!password || String(password).trim().length < 4) {
      return response.status(400).json({ message: 'Password must be at least 4 characters long' })
    }

    const normalizedEmail = String(email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return response.status(400).json({ message: 'A valid email address is required' })
    }
    const selectedAcademicLevel = Number(academicLevel)
    const cohortStartYear = Number(academicYear) || (new Date().getFullYear() - (selectedAcademicLevel - 1))
    const normalizedDepartment = String(department || '').trim().toUpperCase()
    if (!Number.isInteger(selectedAcademicLevel) || selectedAcademicLevel < 1 || selectedAcademicLevel > 4) {
      return response.status(400).json({ message: 'Select a valid current B.Tech year.' })
    }
    if (!['CSE', 'CSM', 'CSN', 'CSO', 'EEE', 'ME', 'CE', 'ECE'].includes(normalizedDepartment)) {
      return response.status(400).json({ message: 'Select a valid branch.' })
    }

    const existingStudent = await Student.findOne({ rollNo: parsed.rollNo })
    if (existingStudent) {
      return response.status(409).json({ message: 'Student already exists' })
    }

    const settings = await AcademicSettings.findOne({ key: 'default' })
    const activeTerm = settings?.activeTerms?.find((term) => term.academicYear === selectedAcademicLevel)
    const startingSemester = activeTerm?.semester || (selectedAcademicLevel * 2 - 1)
    const student = await Student.create({
      rollNo: parsed.rollNo,
      password: String(password).trim(),
      email: normalizedEmail,
      batch: parsed.batch,
      year: parsed.year,
      admissionYear: cohortStartYear,
      graduationYear: cohortStartYear + 4,
      department: normalizedDepartment,
      studentNumber: parsed.studentNumber,
      currentAcademicYear: selectedAcademicLevel,
      currentSemester: startingSemester,
      section: ''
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
      department: student.department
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
      return response.status(400).json({ message: 'Roll number must be in format B24CS269' })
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
      department: student.department
    })
  } catch (error) {
    return response.status(500).json({ message: 'Server error' })
  }
}
