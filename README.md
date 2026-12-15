# Smart GPS Student ID Card – MERN Web Application

Admin web application for a **Smart GPS Student ID Card**. Each physical card will contain an
**ESP32-C3 SuperMini**, a **NEO-6M GPS** module, a **SIM800L GSM** module and a **LiPo battery**.
Admins manage students, digital ID cards and GPS devices, and track the cards on a live map.

> **Phase 1 (this release):** the hardware is not connected yet. All map coordinates come from a
> **backend GPS simulator** and every simulated record is marked `isSimulated: true` in MongoDB and
> labelled **SIMULATED** in the UI. The hardware API endpoint is already in place and secured.

---

## Tech stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 19, Vite, JavaScript, Tailwind CSS v4, React Router, Axios, React Leaflet + OpenStreetMap, qrcode.react, jsPDF |
| Backend  | Node.js, Express 5, MongoDB, Mongoose, JWT, bcryptjs, dotenv, CORS, nodemon |

Frontend and backend are completely separate apps that talk over a REST API.

## Folder structure

```
SmartCard/
├── backend/
│   ├── config/          db.js (MongoDB connection), settings.js (env-driven defaults)
│   ├── controllers/     auth, student, device, location, simulation, dashboard
│   ├── models/          Admin, Student, Device, Location
│   ├── routes/          auth, student, device, location, simulation, dashboard
│   ├── middleware/      authMiddleware.js (admin JWT + device API key), errorMiddleware.js
│   ├── services/        locationService.js, simulationService.js, assignmentService.js
│   ├── utils/           ApiError, validators, geo helpers, device keys, createAdmin.js (setup script)
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/  common/ layout/ dashboard/ students/ idCards/ devices/ tracking/
│   │   ├── pages/       Login, Dashboard, Students, IDCards, Devices, LiveTracking, LocationHistory, Settings
│   │   ├── services/    api.js, authService, studentService, deviceService, locationService
│   │   ├── context/     AuthContext.jsx
│   │   ├── hooks/       useAuth, useInterval, useDebounce
│   │   ├── routes/      ProtectedRoute.jsx
│   │   ├── utils/       format.js, image.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── README.md
└── .gitignore
```

## Prerequisites

- **Node.js 20+** (tested with Node 26) and npm
- **MongoDB 6+** running locally (tested with MongoDB 8.2), or a MongoDB Atlas connection string

## 1. MongoDB setup

macOS (Homebrew):

```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

Windows/Linux: install MongoDB Community Server and start the `mongod` service.
The default URI `mongodb://127.0.0.1:27017/smart_gps_student_id` creates the database automatically.

## 2. Environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit **backend/.env** and set a long random `JWT_SECRET`. The server refuses to start with the placeholder value.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

| Backend variable       | Default | Purpose |
|------------------------|---------|---------|
| `PORT`                 | `5000`  | API port |
| `MONGO_URI`            | `mongodb://127.0.0.1:27017/smart_gps_student_id` | Database |
| `JWT_SECRET`           | *(required)* | Signs admin tokens |
| `JWT_EXPIRES_IN`       | `1d`    | Admin session length |
| `CLIENT_URL`           | `http://localhost:5173` | Allowed CORS origin(s), comma-separated. In development any `localhost` port is also allowed. |
| `SIMULATION_INTERVAL`  | `60000` | Default simulation tick (ms) |
| `DEVICE_OFFLINE_AFTER` | `180000`| A device is *offline* if it has not reported for this long (ms) |

Frontend: `VITE_API_URL=http://localhost:5000/api`

### Google Maps (optional)
Live Tracking uses Google Maps when `VITE_GOOGLE_MAPS_API_KEY` is set in `frontend/.env`; otherwise (or if Google rejects the key) it uses OpenStreetMap.
1. In Google Cloud Console create a project, enable **Maps JavaScript API** and attach a billing account (Google's free monthly usage covers a small admin panel).
2. Create an API key and restrict it to *Websites* (`http://localhost:*/*` plus your production domain) and to the Maps JavaScript API.
3. Put it in `frontend/.env` as `VITE_GOOGLE_MAPS_API_KEY=...` and restart `npm run dev`.
4. Optional: create a Map ID (Google Maps Platform → Map management) and set `VITE_GOOGLE_MAPS_MAP_ID`; the default `DEMO_MAP_ID` is for development.

## 3. Install and run

Backend (terminal 1):

```bash
cd backend
npm install
npm run dev          # nodemon, http://localhost:5000/api
```

Frontend (terminal 2):

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173 (or the next free port)
```

Production build of the frontend: `cd frontend && npm run build`, which outputs to `frontend/dist/`.

## 4. Admin setup (no hardcoded credentials)

There is no default admin. Create one with the setup script, which reads `MONGO_URI` from `backend/.env`:

```bash
cd backend
npm run create-admin -- --name "Demo Admin" --email admin@demo.local --password "ChangeMe-123"
```

- If you leave out `--password`, the script prompts for it with hidden input (recommended outside demos).
- `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables work too.
- To reset a password: `npm run create-admin -- --email admin@demo.local --password "New-Pass-456" --reset`
- Passwords must be at least 8 characters and are stored as bcrypt hashes.

The credentials above are only an example for local testing. Choose your own and never reuse demo credentials in production.

## 5. Using the app / simulation testing

1. Sign in at the frontend URL.
2. **Students → Add student.** Fill in the details and optionally upload a photo, which is resized in the browser and stored in MongoDB.
3. **GPS Devices → Register device**, e.g. `GPS001`. Copy the **device API key** shown once; real hardware needs it later.
4. Assign the device to the student, either with the link icon on the Devices page or from the student's edit form.
5. **ID Cards.** Pick the student to preview the card with its QR code (it encodes the Student ID), then **Print** or **Download PDF**.
6. **Live Tracking → GPS simulation.** Select the device, choose an interval and click **Start simulation**.
   - The default interval is **60 s**. For quick testing, choose **5 s** or **10 s**.
   - The first fix is written immediately, then one per interval, inside the clearly marked
     *TEST AREA – Nashik, Maharashtra* (2 km radius, drawn as a dashed circle).
   - The map refreshes every 5 s and the map header reads **SIMULATED LOCATION – NOT REAL GPS DATA**.
7. Click **Stop**. The timer is cleared and the stop request waits for any in-flight write, so no further records are created.
8. **Location History.** Filter by student, device, date range or source (simulated/real), with pagination.

Checking the data directly in MongoDB:

```bash
mongosh smart_gps_student_id --eval 'db.locations.find().sort({timestamp:-1}).limit(5)'
```

### Simulation via the API (curl)

```bash
TOKEN=$(curl -s -X POST localhost:5000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@demo.local","password":"ChangeMe-123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.token')

curl -X POST localhost:5000/api/simulation/start/GPS001 -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"intervalMs":5000}'
curl localhost:5000/api/simulation/status -H "Authorization: Bearer $TOKEN"
curl -X POST localhost:5000/api/simulation/stop/GPS001 -H "Authorization: Bearer $TOKEN"
```

## API overview

All responses use `{ "success": true, "data": … }` or `{ "success": false, "message": "…", "errors": { field: msg } }`.
Every endpoint except login, health and the hardware endpoint requires `Authorization: Bearer <JWT>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | `/api/auth/login` | Admin login, returns a JWT |
| GET    | `/api/auth/me` | Current admin |
| PUT    | `/api/auth/password` | Change password |
| GET    | `/api/dashboard/stats` | Counts, recent locations/registrations, device status |
| POST   | `/api/students` | Create student (optional `assignedDevice`) |
| GET    | `/api/students` | List: `search`, `collegeName`, `department`, `device=assigned\|unassigned`, `page`, `limit` |
| GET    | `/api/students/:id` | One student |
| PUT    | `/api/students/:id` | Update (including device change) |
| DELETE | `/api/students/:id` | Delete (frees the device; history kept) |
| POST   | `/api/devices` | Register device; returns the one-time `apiKey` |
| GET    | `/api/devices` | List: `search`, `status`, `connectivity=online\|offline`, `assigned`, `page`, `limit` |
| GET    | `/api/devices/:id` | One device plus latest location (`:id` = Mongo id or `GPS001`) |
| PUT    | `/api/devices/:id` | Update status/notes |
| DELETE | `/api/devices/:id` | Delete (stops simulation, unassigns) |
| PUT    | `/api/devices/:id/assign` | `{ "studentId": "<id>" }` or `{ "studentId": null }` to unassign |
| POST   | `/api/devices/:id/regenerate-key` | Issue a new device API key |
| POST   | `/api/locations/update` | **Hardware endpoint**: device API key auth (see below) |
| GET    | `/api/locations/latest` | Latest fix for every device (with device and student) |
| GET    | `/api/locations/:deviceId` | Latest fix for one device |
| GET    | `/api/locations/history` | History: `studentId`, `deviceId`, `from`, `to`, `source=simulated\|real`, `page`, `limit` |
| GET    | `/api/locations/history/:deviceId` | History of one device |
| POST   | `/api/simulation/start/:deviceId` | Start (body `{ "intervalMs": 5000–600000 }`, optional) |
| POST   | `/api/simulation/stop/:deviceId` | Stop |
| GET    | `/api/simulation/status` | Running simulations and the test area |
| GET    | `/api/health` | Health check |

## MongoDB collections

| Collection | Key fields | Notes |
|------------|-----------|-------|
| `admins`    | name, email (unique), password (bcrypt, never returned) | |
| `students`  | studentId (unique, upper-cased), name, photo, collegeName, department, rollNumber, mobile, guardianMobile, assignedDevice → Device | Partial unique index on `assignedDevice` |
| `devices`   | deviceId (unique), studentId → Student, status (active/inactive/maintenance), batteryLevel, lastSeen, isSimulation, apiKeyHash (hidden), createdAt | Partial unique index on `studentId`; `isOnline` is derived from `lastSeen` |
| `locations` | deviceId, studentId → Student, latitude, longitude, speed, batteryLevel, timestamp, isSimulated, receivedAt | One document per fix; indexes on `{deviceId,timestamp}`, `{studentId,timestamp}`, `{timestamp}` |

A device can belong to only one student, and a student can have only one device. The API enforces this with
clear 409 errors, and the unique indexes enforce it at database level too.

## Future hardware integration (ESP32-C3 + SIM800L)

```
NEO-6M GPS → ESP32-C3 → SIM800L GSM/GPRS → Express API → MongoDB → React website → Live map
```

The device sends:

```http
POST /api/locations/update
Content-Type: application/json
x-device-key: <device API key from registration>

{ "deviceId": "GPS001", "latitude": 19.9975, "longitude": 73.7898, "speed": 0, "batteryLevel": 85, "timestamp": "2026-12-09T10:00:00Z" }
```

- Devices authenticate with their **own API key**, separate from admin JWTs. Only a SHA-256 hash is stored, and keys can be regenerated.
- Unknown devices, wrong keys and inactive devices are rejected (401/403).
- The server validates coordinate ranges, rejects `0,0` (no GPS fix), checks speed and battery ranges, and rejects timestamps in the future.
- Real fixes are saved with `isSimulated: false` and update the device's `lastSeen` and battery.

## Known limitations / pending work

- **Hardware not connected.** All live data comes from the simulator until the ESP32-C3 firmware is written.
- Simulation timers live in the API process. If the backend restarts, running simulations stop; their flags are cleared on boot and you can restart them from the UI. A single backend instance is assumed.
- The map updates by polling every 5 s; there are no WebSockets yet.
- The SIM800L only supports plain HTTP in practice (TLS support is weak). Plan a secure transport, e.g. an HTTPS-terminating proxy or a modem with TLS, before deploying real devices.
- Student photos are stored as compressed data URLs in MongoDB (~20–60 KB each). For large deployments, move them to object storage.
- No login rate limiting or multi-admin role management yet. Add rate limiting (e.g. express-rate-limit) before exposing the API publicly.
- The admin JWT is kept in `localStorage`. MongoDB is the only database; localStorage holds just the session token.
- macOS: if port 5000 is taken by *AirPlay Receiver*, change `PORT` in `backend/.env` and `VITE_API_URL` in `frontend/.env`.
