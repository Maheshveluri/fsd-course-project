import { Router } from 'express'
import {
  createFaculty,
  deleteFaculty,
  clearMyAvailability,
  downloadTimetableImport,
  exportCurrentTimetable,
  getFaculty,
  getFacultyById,
  getTimetableImportHistory,
  importTimetable,
  loginAdmin,
  getAdminRegistrationStatus,
  loginFaculty,
  registerAdmin,
  updateLocation,
  updateMyTimetable,
  updateReason,
  updateStatus,
  updateTimetable
} from '../controllers/facultyController.js'
import { requireFaculty, requireFacultyOrAdmin } from '../middleware/facultyAuth.js'
import { requireAdmin } from '../middleware/facultyAuth.js'
import { getAcademicSettings, updateAcademicSettings, listStudents, listAcademicSections, updateStudentPlacement, promoteStudents, undoLastPromotion } from '../controllers/academicController.js'
import { getTimetable, getTimetableTerms } from '../controllers/timetableController.js'
import { requestPasswordReset, resetPassword } from '../controllers/passwordResetController.js'

const router = Router()

router.get('/', getFaculty)
router.get('/search', getFaculty)
router.get('/academic/settings', getAcademicSettings)
router.get('/academic/students', requireAdmin, listStudents)
router.get('/academic/sections', requireFaculty, listAcademicSections)
router.get('/timetable/terms', getTimetableTerms)
router.get('/timetable', getTimetable)
router.put('/academic/settings', requireAdmin, updateAcademicSettings)
router.post('/academic/promote', requireAdmin, promoteStudents)
router.post('/academic/promote/undo', requireAdmin, undoLastPromotion)
router.put('/academic/students/:id', requireAdmin, updateStudentPlacement)
router.get('/timetable/imports', requireAdmin, getTimetableImportHistory)
router.get('/timetable/imports/:importId/download', requireAdmin, downloadTimetableImport)
router.get('/timetable/export.xlsx', requireAdmin, exportCurrentTimetable)
router.post('/timetable/import', requireAdmin, importTimetable)
router.put('/me/timetable', requireFaculty, updateMyTimetable)
router.delete('/me/availability', requireFaculty, clearMyAvailability)
router.get('/:id', getFacultyById)
router.post('/login', loginFaculty)
router.post('/forgot-password', requestPasswordReset)
router.post('/reset-password', resetPassword)
router.post('/admin/register', registerAdmin)
router.get('/admin/registration-status', getAdminRegistrationStatus)
router.post('/admin/login', loginAdmin)
router.post('/', requireAdmin, createFaculty)
router.delete('/:id', requireAdmin, deleteFaculty)
router.put('/:id/status', requireFacultyOrAdmin, updateStatus)
router.put('/:id/location', requireFacultyOrAdmin, updateLocation)
router.put('/:id/reason', requireFacultyOrAdmin, updateReason)
router.put('/:id/timetable', requireFaculty, updateTimetable)

export default router
