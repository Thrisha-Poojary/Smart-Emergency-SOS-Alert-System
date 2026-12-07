import { Router } from 'express';
import {
  getAlert,
  listAlerts,
  triggerSos,
  updateAlertStatus,
} from '../controllers/alerts.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { sosRateLimiter } from '../middleware/rateLimit.middleware';

const router = Router();

// All alert routes require authentication
router.use(requireAuth);

router.post('/sos', sosRateLimiter, triggerSos);
router.get('/', listAlerts);
router.get('/:id', getAlert);
router.patch('/:id/status', updateAlertStatus);

export default router;
