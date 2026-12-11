import express from 'express';
import {
  getChats,
  createChat,
  getChatById,
  updateGroupChat,
  addParticipants,
  removeParticipant,
} from '../controllers/chat.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getChats);
router.post('/', createChat);
router.get('/:id', getChatById);
router.put('/:id/group', updateGroupChat);
router.post('/:id/add-participants', addParticipants);
router.delete('/:id/remove-participant/:userId', removeParticipant);

export default router;