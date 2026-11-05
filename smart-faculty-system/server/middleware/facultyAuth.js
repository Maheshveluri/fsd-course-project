import { createHmac, timingSafeEqual } from 'node:crypto'

function getSecret() {
  return process.env.AUTH_SECRET || 'smart-faculty-system-local-secret-change-before-deploying'
}

export function createToken(role, subject) {
  const payload = Buffer.from(JSON.stringify({
    role,
    ...(role === 'faculty' ? { facultyId: subject } : role === 'admin' ? { adminId: subject } : { rollNo: subject }),
    expiresAt: Date.now() + 8 * 60 * 60 * 1000
  })).toString('base64url')
  const signature = createHmac('sha256', getSecret()).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function createFacultyToken(facultyId) {
  return createToken('faculty', facultyId)
}

function readToken(request, expectedRole) {
  const token = String(request.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const [payload, suppliedSignature] = token.split('.')
  if (!payload || !suppliedSignature) return null

  const expectedSignature = createHmac('sha256', getSecret()).update(payload).digest()
  const receivedSignature = Buffer.from(suppliedSignature, 'base64url')
  if (receivedSignature.length !== expectedSignature.length || !timingSafeEqual(receivedSignature, expectedSignature)) return null

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (session.role !== expectedRole || session.expiresAt < Date.now()) return null
    return session
  } catch {
    return null
  }
}

export function requireFacultyOrAdmin(request, response, next) {
  const facultySession = readToken(request, 'faculty')
  const adminSession = readToken(request, 'admin')
  if (!facultySession && !adminSession) return response.status(401).json({ message: 'A valid login is required.' })
  request.auth = facultySession || adminSession
  return next()
}

export function requireFaculty(request, response, next) {
  const session = readToken(request, 'faculty')
  if (!session?.facultyId) {
    return response.status(401).json({ message: 'Faculty login is required or has expired.' })
  }
    request.auth = session
    return next()
}

export function requireAdmin(request, response, next) {
  const session = readToken(request, 'admin')
  if (!session?.adminId) return response.status(401).json({ message: 'Admin login is required or has expired.' })
  request.auth = session
  return next()
}

export function requireStudent(request, response, next) {
  const session = readToken(request, 'student')
  if (!session?.rollNo) return response.status(401).json({ message: 'Student login is required or has expired.' })
  request.auth = session
  return next()
}
