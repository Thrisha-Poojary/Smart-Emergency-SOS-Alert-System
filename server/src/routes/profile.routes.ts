import { Router } from 'express';
import { getProfile } from '../controllers/auth.controller';
import { updateProfile } from '../controllers/profile.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// Protected user profile endpoints (users can only read/update their own profile via req.user.userId)
router.get('/', requireAuth, getProfile);
router.put('/', requireAuth, updateProfile);

export default router;
