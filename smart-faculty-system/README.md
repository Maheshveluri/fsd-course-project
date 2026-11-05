# Smart Faculty System

Smart Faculty System is a full-stack web application for managing faculty availability, academic cohorts, class sections, semester-specific timetables, and student access to live faculty information.

The platform provides separate workflows for administrators, faculty members, and students. Administrators control the academic calendar and timetable structure, faculty members maintain their availability and teaching schedules, and students view the timetable and live faculty status relevant to their own cohort and section.

## Features

### Administration

- Admin registration and login.
- Academic-year and semester controls for all four B.Tech years.
- Support for both semesters in every year:
  - Year 1: Semesters 1 and 2
  - Year 2: Semesters 3 and 4
  - Year 3: Semesters 5 and 6
  - Year 4: Semesters 7 and 8
- Cohort configuration, such as `2024–2028`.
- Student academic placement management.
- Automatic semester promotion.
- Automatic section progression, such as `5CSE5 → 6CSE5`.
- Graduation archiving after Semester 8.
- Faculty creation and management.
- Excel timetable import, validation, history, download, and export.
- Preservation of historical timetable records.

### Faculty

- Faculty registration and login.
- Availability, location, and reason updates.
- Password reset through configured email.
- Timetable editing for the active year, semester, cohort, and section.
- Server-side rejection of inactive semester timetable updates.
- Faculty schedule updates reflected in the student view.

### Students

- Registration using roll number, branch, and current B.Tech year.
- Automatic cohort calculation. For example, in 2026:

  | Current year | Cohort |
  | --- | --- |
  | Year 1 | 2026–2030 |
  | Year 2 | 2025–2029 |
  | Year 3 | 2024–2028 |
  | Year 4 | 2023–2027 |

- Automatic current academic year and semester assignment.
- Current semester timetable shown by default.
- Previous semester history for the same cohort.
- Future semester and other-cohort timetable protection.
- Live faculty status layered over scheduled classes.
- Faculty search and availability filtering.
- Password reset through configured email.

## Technology stack

- React 19 and Vite
- Node.js and Express
- MongoDB and Mongoose
- Nodemailer for password reset email
- SheetJS (`xlsx`) for timetable import/export
- HMAC-signed role tokens for faculty and admin sessions

## Project structure

```text
smart-faculty-system/
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       └── index.css
├── server/
│   ├── config/
│   ├── controllers/
│   ├── data/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── .env.example
└── README.md
```

## Academic progression model

Each student belongs to one four-year cohort and progresses through eight semesters:

```text
Year 1: Semester 1 → Semester 2
Year 2: Semester 3 → Semester 4
Year 3: Semester 5 → Semester 6
Year 4: Semester 7 → Semester 8
```

When an administrator promotes a cohort:

1. The current cohort is identified by academic year and semester.
2. Students advance to the next semester.
3. Section labels can advance automatically, for example `5CSE5` to `6CSE5`.
4. Semester 8 students are archived as graduated.
5. Previous timetable records remain stored for historical viewing.

Students can view only semesters up to their current semester and only for their own cohort. Future semesters and other cohorts are not exposed.

## Requirements

- Node.js 18 or later
- npm
- MongoDB 6 or later, local or hosted
- Gmail with a dedicated App Password if password reset email is required

## Installation

```bash
cd server
npm install

cd ../client
npm install
```

## Environment configuration

Create the server environment file.

Windows PowerShell:

```powershell
cd server
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cd server
cp .env.example .env
```

Configure `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/smart-faculty-system
AUTH_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:5173
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-sender@gmail.com
SMTP_PASS=your-google-app-password
EMAIL_FROM=Smart Faculty System <your-sender@gmail.com>
```

| Variable | Purpose |
| --- | --- |
| `PORT` | Express server port. Defaults to `5000`. |
| `MONGODB_URI` | MongoDB connection string. |
| `AUTH_SECRET` | Secret used to sign faculty and admin session tokens. |
| `CLIENT_URL` | Frontend URL used in password reset links. |
| `SMTP_HOST` | SMTP server hostname. |
| `SMTP_PORT` | SMTP server port. |
| `SMTP_USER` | SMTP sender account. |
| `SMTP_PASS` | SMTP App Password. |
| `EMAIL_FROM` | Display name and address for outgoing email. |

Never commit `server/.env`. Never use a personal Gmail password as `SMTP_PASS`; use a dedicated Google App Password and rotate it if exposed.

## Running locally

Start the backend in one terminal:

```bash
cd server
npm run dev
```

Start the frontend in a second terminal:

```bash
cd client
npm run dev
```

Open `http://localhost:5173`. The backend API runs on `http://localhost:5000`.

The frontend sends `/api` requests through the Vite proxy to the backend.

## Production build

```bash
cd client
npm run build
npm run preview
```

Run the backend without Nodemon:

```bash
cd server
npm start
```

## API areas

```text
/api/health
/api/student
/api/faculty
/api/faculty/academic
/api/faculty/timetable
```

The API supports student, faculty, and admin authentication; password reset; faculty availability; academic settings; promotion; student placement management; timetable retrieval; and Excel timetable import/export.

## Timetable workflow

### Admin

1. Configure the active semester for each B.Tech year.
2. Configure the cohort start year, such as `2024`.
3. Import or maintain the skeleton timetable.
4. Review timetable history.
5. Promote students when the academic term changes.

### Faculty

1. Log in.
2. Select an active academic year.
3. Select its active semester.
4. Select the target section.
5. Enter teaching periods and save.

The backend validates the year, semester, cohort, and section before saving.

### Student

1. Register with roll number, branch, and current B.Tech year.
2. The system calculates the cohort and current placement.
3. The current semester timetable is displayed automatically.
4. Previous semesters can be selected for the same cohort.
5. Future semesters and other cohorts remain unavailable.
6. Faculty availability appears over scheduled timetable entries.

## Data model

### Student

Stores roll number, email, branch, admission year, graduation year, current B.Tech year, current semester, section, and archive state.

### Faculty

Stores profile information, live availability, and timetable compatibility data.

### Timetable

Stores permanent timetable records with faculty, cohort start year, academic year, semester, branch, section, day, time, subject, block, room, and shared faculty information.

### Academic settings

Stores active terms for each B.Tech year and promotion history. These settings determine which faculty timetable targets are editable and which semester students see by default.

## Security considerations

The current implementation provides basic role-based controls for local and MVP deployments. Before production deployment, consider:

- Hashing passwords with Argon2 or bcrypt instead of plaintext storage.
- Moving session tokens to secure, HTTP-only cookies.
- Adding rate limiting and account lockout controls.
- Enforcing HTTPS and restricting CORS.
- Adding audit logs for admin changes and promotions.
- Rotating `AUTH_SECRET` and SMTP credentials.
- Adding automated database backups.
- Removing development seed data from production.

## Development guidelines

- Keep academic placement data separate from timetable data.
- Never delete historical timetable records during semester transitions.
- Query timetables using cohort, year, semester, branch, and section.
- Protect admin operations on the server, not only in the frontend.
- Validate Excel imports before writing to MongoDB.
- Do not commit secrets, generated files, or local `.env` files.

## Troubleshooting

### MongoDB connection error

Confirm MongoDB is running and `MONGODB_URI` is correct.

### Port 5000 is already in use

```powershell
$env:PORT="5001"
npm start
```

### Password reset email does not arrive

Check SMTP values, use a Google App Password, verify the saved email address, and inspect backend logs.

### Timetable is empty

Confirm that the timetable matches the student’s cohort, branch, academic year, semester, and section. Also confirm that the active academic term is configured by an administrator.

## License

Add the project license and ownership terms before public distribution.
