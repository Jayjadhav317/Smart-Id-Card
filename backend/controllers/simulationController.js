import { startSimulation, stopSimulation, getSimulationStatus } from '../services/simulationService.js';

// POST /api/simulation/start/:deviceId   body: { intervalMs?: number }
export async function start(req, res) {
  const data = await startSimulation(req.params.deviceId, { intervalMs: req.body?.intervalMs });
  res.status(201).json({ success: true, message: `Simulation started for ${data.deviceId}`, data });
}

// POST /api/simulation/stop/:deviceId
export async function stop(req, res) {
  const data = await stopSimulation(req.params.deviceId);
  res.json({ success: true, message: `Simulation stopped for ${data.deviceId}`, data });
}

// GET /api/simulation/status
export function status(_req, res) {
  res.json({ success: true, data: getSimulationStatus() });
}
