import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { start, stop, status } from '../controllers/simulationController.js';

const router = Router();
router.use(protect);

router.get('/status', status);
router.post('/start/:deviceId', start);
router.post('/stop/:deviceId', stop);

export default router;
