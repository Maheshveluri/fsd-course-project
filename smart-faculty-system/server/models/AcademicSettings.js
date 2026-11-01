import mongoose from 'mongoose'

const promotionSchema = new mongoose.Schema({
  fromAcademicYear: Number,
  fromSemester: Number,
  toAcademicYear: Number,
  toSemester: Number,
  studentsPromoted: Number,
  studentsGraduated: Number,
  promotedAt: { type: Date, default: Date.now }
}, { _id: false })

const academicSettingsSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'default' },
  activeAcademicYear: { type: Number, min: 1, max: 4, default: 1 },
  activeSemester: { type: Number, min: 1, max: 8, default: 1 },
  activeTerms: {
    type: [{ academicYear: { type: Number, min: 1, max: 4 }, semester: { type: Number, min: 1, max: 8 }, batchStartYear: { type: Number, min: 2000, max: 2100, default: null } }],
    default: [
      { academicYear: 1, semester: 1 },
      { academicYear: 2, semester: 3 },
      { academicYear: 3, semester: 5 },
      { academicYear: 4, semester: 7 }
    ]
  },
  academicSession: { type: String, default: '' },
  semesterStartsAt: { type: Date, default: null },
  promotionHistory: { type: [promotionSchema], default: [] }
}, { timestamps: true })

export default mongoose.model('AcademicSettings', academicSettingsSchema)
