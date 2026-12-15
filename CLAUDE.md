# Smart GPS Student ID Card – context for Claude

A MERN admin app for smart student ID cards. Each card holds an **ESP32-C3 SuperMini + NEO-6M GPS** (SIM800L planned) and reports its location to this backend. Admins manage students, print ID cards, register GPS devices and watch them on a live map.

`README.md` has full setup, the API table and the folder tree. This file records **current state, conventions and decisions** so a new session can continue safely.

## How the user works with Claude (follow these)
- **Inspect first, read-only**, report findings, and **wait for approval** before changing anything when the user asks for a report.
- Make **minimal, scoped changes**. Don't restructure folders, duplicate servers or routes, or create new apps.
- **Never** read or print `.env` values, API keys, JWTs or passwords (listing variable *names* is fine). Never commit secrets.
- **Never write to the real database** (`smart_gps_student_id` on local MongoDB `127.0.0.1`). No seed, cleanup or migration scripts against it. Read-only queries are OK when needed.
- **Testing:** use a **throwaway database** (`sgps_<name>_<timestamp>` on the same local MongoDB) and drop it afterwards. Run scripts from `backend/` with `node --env-file=.env <script>`, override the DB name in the URI, and keep test scripts outside the project (scratchpad).
- Don't change the ESP32 ingestion endpoint, device auth/registration or Mongo schemas unless explicitly asked.
- **Not a git repo:** there's no git status or diff. Don't commit or push unless asked.
- Kill only processes you started, by PID (no `pkill`). Don't delete `backend/file.txt` (the user's file).
- Final reports: list exact files changed, separate *tests run* from *tests the user must run*, and never claim hardware success without real evidence.

## Running
- Backend: `cd backend && npm run dev` (nodemon, port **5000**, listens on all interfaces).
- Frontend: `cd frontend && npm run dev` (Vite; usually ends up on **5174** because another project uses 5173). In development, CORS allows any `localhost:<port>`.
- Admin accounts are created with `npm run create-admin -- --name ... --email ... --password ...` (no hardcoded credentials).
- Stack: Express 5 (ESM, async errors handled natively), Mongoose 9, React 19 + Vite 8, Tailwind v4 (custom classes use `@utility`, not `@apply` on components), Leaflet / Google Maps.

## Architecture essentials
- `backend/`: routes → controllers → services → models. Errors are thrown as `ApiError` and returned as `{ success:false, message, errors? }` by `middleware/errorMiddleware.js`.
- **Two auth systems:**
  - Admin: JWT `Authorization: Bearer` (`protect`).
  - Hardware: `x-device-key` header + `deviceId` in the body (`deviceAuth`). Only a SHA-256 hash of the key is stored; the key is shown once on registration or regeneration.
- **Models:**
  - `Admin`.
  - `Student`, with `studentId` string and `assignedDevice`.
  - `Device`, with `deviceId` (e.g. `GPS001`, stored uppercase), `studentId`, `status`, `lastSeen`, `batteryLevel`, `isSimulation` and `apiKeyHash`.
  - `Location`: one document per fix, with `deviceId` string, `studentId` (snapshot at record time), lat/lng, speed, battery, `timestamp`, `receivedAt` (server time) and `isSimulated`.
- **Linking:** each device belongs to at most one student and each student has at most one device (unique partial indexes). Online means `lastSeen` is within `DEVICE_OFFLINE_AFTER` (default 3 min).
- **Deleting** a device removes its record, unassigns the student and stops its simulation, but **keeps location history**.
- **GPS simulation** runs on the backend (`services/simulationService.js`) with one in-memory timer per device. It writes through the same `recordLocation()` used by hardware, with `isSimulated: true`, inside a labelled Nashik test area. The UI labels simulated data clearly.

## Hardware integration (working)
- The ESP32-C3 + NEO-6M connect over a phone hotspot. The Mac's IP was `10.80.254.221`; hotspot IPs can change, and the backend startup log prints the current LAN `/health` URL.
- `GET /health` → `{"success":true,"message":"Smart GPS Backend Connected"}`: plain connectivity check with no auth and no database access.
- GPS ingestion is the existing `POST /api/locations/update`:
  ```
  Headers: Content-Type: application/json, x-device-key: <device API key>
  Body:    { "deviceId": "GPS001", "latitude": 19.94, "longitude": 73.77,
             "speed": 0, "batteryLevel": 87, "timestamp": "<optional ISO UTC>" }
  ```
  It returns 201 on success. It rejects `0,0` (no fix), out-of-range values and timestamps more than 5 minutes in the future. Unknown or deleted devices get 401; inactive devices get 403.
- Real device **GPS001** is registered, assigned to a student and posting real fixes about every 60–80 s. Firmware lives in the Arduino IDE, not in this repo.

## Work done in this session (chronological)
1. Built the full app (backend + frontend) per the original spec.
2. Created the first admin account, because the login failed when no admin existed.
3. Added `GET /health` and LAN URL logging to `backend/server.js`; provided an ESP32 connectivity sketch. The user confirmed the ESP32 reached the backend.
4. Inspected the backend for GPS integration: the existing `Location` model and `/api/locations/update` were sufficient, so no backend change was needed.
5. **Google Maps on Live Tracking** (frontend only, no new npm packages):
   - `frontend/src/utils/googleMaps.js` loads the script and handles key failures.
   - `components/tracking/GoogleTrackingMap.jsx` draws the map with advanced markers, an info window and a Map/Satellite toggle.
   - `components/tracking/mapShared.jsx` holds the shared pin SVG and popup.
   - `TrackingMap.jsx` chooses Google when `VITE_GOOGLE_MAPS_API_KEY` is set; otherwise, or if Google rejects the key, it falls back to OpenStreetMap/Leaflet.
   - Optional `VITE_GOOGLE_MAPS_MAP_ID` (defaults to `DEMO_MAP_ID`). Setup steps are in the README.
6. **"Deleted GPS001 still shows" investigation:** not a bug. The read-only DB check showed GPS001 had been **deleted and re-registered** with the same ID and was still active and posting. Two real weaknesses were found and fixed (items 7–8).
7. **Reused device IDs** (`backend/services/locationService.js`): `findLatestForDevice(deviceId, since?)` only considers fixes with `receivedAt >= device.createdAt`, so a re-registered ID doesn't inherit the old device's last position. History is untouched. Added `findRecentRealFix(deviceId, withinMs, since)`.
8. **Simulation start guard** (`simulationService.js`): starting a simulation returns **409** if the device received a real fix within `DEVICE_OFFLINE_AFTER`.
9. **Simulation tick guard** (`simulationService.js`): every tick checks for a recent real fix and, if found, auto-stops via `stopFromTick()` (clears the timer, removes it from `running` and clears `isSimulation` only if still current) **before** writing, and logs the reason. Deleted or inactive devices use the same teardown. Only `isSimulated:false` records trigger it, and fixes from a deleted same-ID device are ignored.
   - Verified with 36 passing checks on throwaway databases. The real database was not modified.

## Open items / ideas (not done)
- `VITE_GOOGLE_MAPS_API_KEY` is empty until the user adds a key from Google Cloud (Maps JavaScript API + billing, key restricted to their domains).
- There's no automated test suite in the repo; verification scripts were ad-hoc in the scratchpad.
- Possible next steps: an ESP32 sketch that posts NEO-6M fixes every 60 s (TinyGPS++ + HTTPClient, with retry), SIM800L/GPRS transport, and surfacing "simulation auto-stopped" in the UI (currently it's only logged and the simulation disappears from the running list).
