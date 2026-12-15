import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getDevices,
  getDevice,
  createDevice,
  updateDevice,
  deleteDevice,
  assignDeviceToStudent,
  regenerateKey,
} from '../controllers/deviceController.js';

const router = Router();
router.use(protect);

router.route('/').get(getDevices).post(createDevice);
router.put('/:id/assign', assignDeviceToStudent);
router.post('/:id/regenerate-key', regenerateKey);
router.route('/:id').get(getDevice).put(updateDevice).delete(deleteDevice);

export default router;
