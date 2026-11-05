import { Router } from 'express'
import { getStudentProfile, getStudentSections, loginStudent, registerStudent } from '../controllers/studentController.js'
import { requireStudent } from '../middleware/facultyAuth.js'
import { requestPasswordReset, resetPassword } from '../controllers/passwordResetController.js'

const router = Router()

router.post('/register', registerStudent)
router.post('/login', loginStudent)
router.get('/me', requireStudent, getStudentProfile)
router.get('/sections', requireStudent, getStudentSections)
router.post('/forgot-password', requestPasswordReset)
router.post('/reset-password', resetPassword)

export default router
