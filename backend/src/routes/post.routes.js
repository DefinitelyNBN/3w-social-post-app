import { Router } from 'express';
import { addComment, createPost, listPosts, toggleLike } from '../controllers/post.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, listPosts);          // public feed
router.post('/', requireAuth, createPost);
router.post('/:id/like', requireAuth, toggleLike);
router.post('/:id/comments', requireAuth, addComment);

export default router;
