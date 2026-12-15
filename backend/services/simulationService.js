import Device from '../models/Device.js';
import settings from '../config/settings.js';
import ApiError from '../utils/ApiError.js';
import { distanceMeters, bearingDegrees, movePoint } from '../utils/geo.js';
import { recordLocation, findLatestForDevice, findRecentRealFix } from './locationService.js';

/**
 * Backend GPS simulator.
 *
 * Generates fake GPS fixes inside a clearly labelled test area and stores
 * them through the same recordLocation() path real hardware will use, with
 * isSimulated = true. Runs entirely on the server (not in React).
 *
 * One timer per device is kept in `running`; starting a device that is
 * already in the map is rejected, which prevents duplicate timers.
 */

export const TEST_AREA = Object.freeze({
  name: 'TEST AREA – Nashik, Maharashtra (simulated)',
  latitude: 19.9975,
  longitude: 73.7898,
  radiusMeters: 2000,
});

/** deviceId (uppercase string) -> simulation state */
const running = new Map();

const rand = (min, max) => min + Math.random() * (max - min);

function randomPointInTestArea() {
  return movePoint(TEST_AREA.latitude, TEST_AREA.longitude, rand(0, TEST_AREA.radiusMeters * 0.6), rand(0, 360));
}

/** Compute the next simulated position: a gentle random walk that stays inside the test area. */
function nextPosition(state) {
  const moving = Math.random() > 0.2; // 20% of ticks the student is standing still
  const speedKmh = moving ? rand(3, 20) : 0;
  const meters = (speedKmh * 1000 * state.intervalMs) / 3600000;

  state.heading = (state.heading + rand(-45, 45) + 360) % 360;
  const fromCentre = distanceMeters(TEST_AREA.latitude, TEST_AREA.longitude, state.latitude, state.longitude);
  if (fromCentre > TEST_AREA.radiusMeters * 0.85) {
    // Turn back toward the centre of the test area.
    state.heading = bearingDegrees(state.latitude, state.longitude, TEST_AREA.latitude, TEST_AREA.longitude);
  }

  const point = meters > 0 ? movePoint(state.latitude, state.longitude, meters, state.heading) : state;
  state.latitude = point.latitude;
  state.longitude = point.longitude;

  state.battery = Math.max(5, state.battery - rand(0.2, 0.8));
  return {
    latitude: Number(state.latitude.toFixed(6)),
    longitude: Number(state.longitude.toFixed(6)),
    speed: Number(speedKmh.toFixed(1)),
    batteryLevel: Math.round(state.battery),
    timestamp: new Date(),
  };
}

const isCurrent = (deviceId, state) => running.get(deviceId) === state;

/**
 * Stop a simulation from inside its own tick (stopSimulation would wait on this very tick).
 * Only clears the device flag if this state was still the registered one, so a newer
 * simulation for the same device is never affected.
 */
async function stopFromTick(deviceId, state, reason) {
  clearInterval(state.timer);
  const wasCurrent = isCurrent(deviceId, state);
  if (wasCurrent) running.delete(deviceId);
  console.warn(`[simulation] stopped ${deviceId} after ${state.ticks} fixes: ${reason}`);
  if (wasCurrent) await Device.updateOne({ deviceId }, { $set: { isSimulation: false } });
}

async function tick(deviceId, state) {
  if (!isCurrent(deviceId, state) || state.busy) return;
  state.busy = true;
  const work = (async () => {
    try {
      const device = await Device.findOne({ deviceId });
      if (!device || device.status !== 'active') {
        await stopFromTick(deviceId, state, 'device was removed or is no longer active');
        return;
      }
      // Real hardware has taken over this device: stop before writing, so simulated and
      // real fixes never mix. Only isSimulated=false records count, so the simulation's
      // own fixes never trigger this. Same window as the "online" status (DEVICE_OFFLINE_AFTER).
      const recentReal = await findRecentRealFix(deviceId, settings.deviceOfflineAfterMs, device.createdAt);
      if (recentReal) {
        await stopFromTick(
          deviceId,
          state,
          `real GPS fix received at ${new Date(recentReal.receivedAt).toISOString()} – the physical device is reporting, ` +
            'so simulation was stopped to keep real and simulated data separate'
        );
        return;
      }
      // Re-check after the awaits: if stop was requested meanwhile, write nothing.
      if (!isCurrent(deviceId, state)) return;

      const fix = nextPosition(state);
      await recordLocation(device, fix, { isSimulated: true });
      state.ticks += 1;
      state.lastFix = fix;
      state.lastError = null;
    } catch (err) {
      state.lastError = err.message;
      console.error(`[simulation] ${deviceId} tick failed: ${err.message}`);
    } finally {
      state.busy = false;
    }
  })();
  state.pending = work;
  await work;
}

function publicState(deviceId, state) {
  return {
    deviceId,
    intervalMs: state.intervalMs,
    startedAt: state.startedAt,
    ticks: state.ticks,
    lastFix: state.lastFix,
    lastError: state.lastError,
  };
}

export function resolveInterval(requested) {
  if (requested === undefined || requested === null || requested === '') return settings.simulationIntervalMs;
  const ms = Number(requested);
  if (!Number.isInteger(ms) || ms < settings.simulationMinIntervalMs || ms > settings.simulationMaxIntervalMs) {
    throw ApiError.badRequest(
      `intervalMs must be an integer between ${settings.simulationMinIntervalMs} and ${settings.simulationMaxIntervalMs}`
    );
  }
  return ms;
}

export async function startSimulation(rawDeviceId, { intervalMs } = {}) {
  const deviceId = String(rawDeviceId || '').trim().toUpperCase();
  const interval = resolveInterval(intervalMs);

  const device = await Device.findOne({ deviceId });
  if (!device) throw ApiError.notFound(`Device ${deviceId} not found`);
  if (device.status !== 'active') throw ApiError.badRequest(`Device ${deviceId} is ${device.status}; activate it first`);

  // Never mix simulated fixes into a device that is live on real hardware.
  // The window matches the "online" window (DEVICE_OFFLINE_AFTER, default 3 min).
  const realWindowMs = settings.deviceOfflineAfterMs;
  const recentReal = await findRecentRealFix(deviceId, realWindowMs, device.createdAt);
  if (recentReal) {
    const secondsAgo = Math.max(0, Math.round((Date.now() - new Date(recentReal.receivedAt).getTime()) / 1000));
    throw ApiError.conflict(
      `Cannot start simulation for ${deviceId}: it sent a real GPS fix ${secondsAgo}s ago, and simulated data would mix ` +
        `with its real track. Use a separate test device, or wait until it has sent no real GPS for ` +
        `${Math.round(realWindowMs / 60000)} min.`
    );
  }

  // Check-and-reserve with no await in between, so two concurrent start
  // requests cannot both create a timer for the same device.
  if (running.has(deviceId)) throw ApiError.conflict(`Simulation is already running for ${deviceId}`);
  const state = {
    intervalMs: interval,
    startedAt: new Date(),
    ticks: 0,
    heading: rand(0, 360),
    battery: device.batteryLevel !== null && device.batteryLevel >= 15 ? device.batteryLevel : 100,
    busy: false,
    pending: null,
    lastFix: null,
    lastError: null,
    timer: null,
    ...randomPointInTestArea(),
  };
  running.set(deviceId, state);

  try {
    // Continue from the last simulated fix if it is still inside the test area.
    const last = await findLatestForDevice(deviceId);
    if (
      last?.isSimulated &&
      distanceMeters(TEST_AREA.latitude, TEST_AREA.longitude, last.latitude, last.longitude) < TEST_AREA.radiusMeters
    ) {
      state.latitude = last.latitude;
      state.longitude = last.longitude;
    }
    await Device.updateOne({ _id: device._id }, { $set: { isSimulation: true } });
  } catch (err) {
    running.delete(deviceId);
    throw err;
  }

  state.timer = setInterval(() => tick(deviceId, state), interval);
  await tick(deviceId, state); // first fix immediately
  console.log(`[simulation] started ${deviceId} every ${interval / 1000}s`);
  return publicState(deviceId, state);
}

export async function stopSimulation(rawDeviceId) {
  const deviceId = String(rawDeviceId || '').trim().toUpperCase();
  const state = running.get(deviceId);
  if (!state) throw ApiError.notFound(`No simulation is running for ${deviceId}`);

  clearInterval(state.timer);
  running.delete(deviceId);
  // Wait for an in-flight write so nothing is saved after we report "stopped".
  if (state.pending) await state.pending.catch(() => {});
  await Device.updateOne({ deviceId }, { $set: { isSimulation: false } });
  console.log(`[simulation] stopped ${deviceId} after ${state.ticks} fixes`);
  return publicState(deviceId, state);
}

/** Stop quietly if running (used when a device is deleted or deactivated). */
export async function stopIfRunning(deviceId) {
  if (running.has(String(deviceId).toUpperCase())) await stopSimulation(deviceId);
}

export function getSimulationStatus() {
  return {
    testArea: TEST_AREA,
    defaultIntervalMs: settings.simulationIntervalMs,
    minIntervalMs: settings.simulationMinIntervalMs,
    maxIntervalMs: settings.simulationMaxIntervalMs,
    running: [...running.entries()].map(([id, state]) => publicState(id, state)),
  };
}

export const isSimulationRunning = (deviceId) => running.has(String(deviceId).toUpperCase());

/** Timers do not survive a restart, so clear stale flags on boot. */
export async function resetSimulationFlags() {
  const { modifiedCount } = await Device.updateMany({ isSimulation: true }, { $set: { isSimulation: false } });
  if (modifiedCount) console.log(`[simulation] cleared ${modifiedCount} stale simulation flag(s) from a previous run`);
}

export async function stopAllSimulations() {
  await Promise.all([...running.keys()].map((id) => stopSimulation(id).catch(() => {})));
}
