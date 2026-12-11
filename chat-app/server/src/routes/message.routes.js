import express from 'express';
import {
  getMessages,
  sendMessage,
  deleteMessage,
  reactToMessage,
  removeReaction,
} from '../controllers/message.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { uploadMessageFile } from '../middleware/upload.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/:chatId', getMessages);
router.post('/:chatId', uploadMessageFile, sendMessage);
router.delete('/:messageId', deleteMessage);
router.post('/:messageId/react', reactToMessage);
router.delete('/:messageId/react', removeReaction);

export default router;