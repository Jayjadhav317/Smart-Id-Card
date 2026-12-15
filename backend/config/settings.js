/**
 * Central place for numeric runtime settings read from the environment,
 * so defaults live in one file instead of being scattered around.
 */
const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const settings = {
  // Default simulation tick: 60 seconds.
  get simulationIntervalMs() {
    return toInt(process.env.SIMULATION_INTERVAL, 60000);
  },
  // Shortest/longest interval an admin may request when starting a simulation.
  simulationMinIntervalMs: 5000,
  simulationMaxIntervalMs: 600000,
  // A device counts as "online" if it reported within this window.
  get deviceOfflineAfterMs() {
    return toInt(process.env.DEVICE_OFFLINE_AFTER, 180000);
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || '1d';
  },
};

export default settings;
