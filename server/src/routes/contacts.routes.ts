import { Router } from 'express';
import {
  createContact,
  deleteContact,
  getContacts,
  updateContact,
} from '../controllers/contacts.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// All emergency contact routes require authentication and are scoped to req.user.userId
router.use(requireAuth);

router.get('/', getContacts);
router.post('/', createContact);
router.put('/:id', updateContact);
router.delete('/:id', deleteContact);

export default router;
