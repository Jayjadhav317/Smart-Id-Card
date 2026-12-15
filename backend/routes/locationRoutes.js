import { Router } from 'express';
import { protect, deviceAuth } from '../middleware/authMiddleware.js';
import { updateFromDevice, latest, latestForDevice, history } from '../controllers/locationController.js';

const router = Router();

// Hardware endpoint: device API key auth (x-device-key), NOT admin JWT.
router.post('/update', deviceAuth, updateFromDevice);

// Admin endpoints (order matters: specific paths before /:deviceId).
router.get('/latest', protect, latest);
router.get('/history', protect, history);
router.get('/history/:deviceId', protect, history);
router.get('/:deviceId', protect, latestForDevice);

export default router;
