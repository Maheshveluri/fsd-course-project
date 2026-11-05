import mongoose from 'mongoose'

const promotionSchema = new mongoose.Schema({
  fromAcademicYear: Number,
  fromSemester: Number,
  toAcademicYear: Number,
  toSemester: Number,
  studentsPromoted: Number,
  studentsGraduated: Number,
  previousActiveAcademicYear: Number,
  previousActiveSemester: Number,
  previousActiveTerms: [{ academicYear: Number, semester: Number }],
  previousFirstYearSections: [{ department: String, sections: [String] }],
  studentChanges: [{
    studentId: String,
    currentAcademicYear: Number,
    currentSemester: Number,
    section: String,
    isArchived: Boolean,
    graduatedAt: Date
  }],
  promotedAt: { type: Date, default: Date.now }
}, { _id: false })

const academicSettingsSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'default' },
  activeAcademicYear: { type: Number, min: 1, max: 4, default: 1 },
  activeSemester: { type: Number, min: 1, max: 8, default: 1 },
  activeTerms: {
    type: [{ academicYear: { type: Number, min: 1, max: 4 }, semester: { type: Number, min: 1, max: 8 } }],
    default: [
      { academicYear: 1, semester: 1 },
      { academicYear: 2, semester: 3 },
      { academicYear: 3, semester: 5 },
      { academicYear: 4, semester: 7 }
    ]
  },
  academicSession: { type: String, default: '' },
  firstYearSections: {
    type: [{ department: { type: String, uppercase: true, trim: true }, sections: { type: [String], default: [] } }],
    default: []
  },
  semesterStartsAt: { type: Date, default: null },
  promotionHistory: { type: [promotionSchema], default: [] }
}, { timestamps: true })

export default mongoose.model('AcademicSettings', academicSettingsSchema)
