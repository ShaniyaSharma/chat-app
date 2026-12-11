import express from 'express';
import {
  getAllUsers,
  getUserById,
  updateProfile,
  uploadAvatar,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  searchUsers,
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { uploadAvatar as uploadAvatarMiddleware } from '../middleware/upload.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getAllUsers);
router.get('/search', searchUsers);
router.get('/:id', getUserById);
router.put('/profile', updateProfile);
router.post('/avatar', uploadAvatarMiddleware, uploadAvatar);
router.post('/friend-request/:userId', sendFriendRequest);
router.put('/friend-request/:userId/accept', acceptFriendRequest);
router.delete('/friend-request/:userId/reject', rejectFriendRequest);

export default router;