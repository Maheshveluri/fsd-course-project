import mongoose from 'mongoose'

const timetableSchema = new mongoose.Schema({
  facultyId: { type: String, required: true, uppercase: true, trim: true },
  facultyName: { type: String, default: '', trim: true },
  academicSession: { type: String, default: '', trim: true },
  batchStartYear: { type: Number, default: null, min: 2000, max: 2100 },
  academicYear: { type: Number, required: true, min: 1, max: 4 },
  semester: { type: Number, required: true, min: 1, max: 8 },
  department: { type: String, required: true, uppercase: true, trim: true },
  section: { type: String, required: true, uppercase: true, trim: true },
  day: { type: String, required: true, trim: true },
  slot: { type: String, required: true, trim: true },
  subject: { type: String, required: true, trim: true },
  subjectCode: { type: String, default: '', trim: true, uppercase: true },
  block: { type: String, default: '', trim: true },
  sharedFaculty: { type: String, default: '', trim: true },
  room: { type: String, default: '', trim: true },
  isArchived: { type: Boolean, default: false }
}, { timestamps: true })

timetableSchema.index({ academicYear: 1, semester: 1, department: 1, section: 1 })
timetableSchema.index({ facultyId: 1, academicYear: 1, semester: 1 })

export default mongoose.model('Timetable', timetableSchema)
