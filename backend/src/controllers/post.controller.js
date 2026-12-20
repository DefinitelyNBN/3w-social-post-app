import mongoose from 'mongoose';
import { Post } from '../models/Post.js';
import { HttpError } from '../utils/httpError.js';
import { validateImage } from '../utils/validation.js';
import { decodeCursor, encodeCursor } from '../utils/cursor.js';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 30;
const MAX_TEXT = 1000;
const MAX_COMMENT = 500;

/**
 * GET /api/posts?limit=10&cursor=...
 * Public: works logged out (viewer-specific "likedByMe" is false then).
 */
export async function listPosts(req, res, next) {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);

    const filter = {};
    if (req.query.cursor) {
      const cursor = decodeCursor(req.query.cursor);
      if (!cursor) throw new HttpError(400, 'Invalid pagination cursor.');
      if (!mongoose.isValidObjectId(cursor.id)) throw new HttpError(400, 'Invalid pagination cursor.');
      filter.$or = [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: new mongoose.Types.ObjectId(cursor.id) } },
      ];
    }

    // Fetch one extra row to know whether another page exists without a count().
    const docs = await Post.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
    const hasMore = docs.length > limit;
    const page = hasMore ? docs.slice(0, limit) : docs;
    const last = page[page.length - 1];

    res.json({
      posts: page.map((post) => post.toPublicJSON(req.user?._id)),
      nextCursor: hasMore && last ? encodeCursor(last.createdAt, last._id) : null,
      hasMore,
      count: page.length,
    });
  } catch (error) {
    next(error);
  }
}

/** POST /api/posts (auth) — text, image, or both. */
export async function createPost(req, res, next) {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const rawImage = req.body?.image;

    if (rawText.length > MAX_TEXT) {
      throw new HttpError(400, `Post text must be ${MAX_TEXT} characters or fewer.`);
    }
    if (!rawText && !rawImage) {
      throw new HttpError(400, 'Write something or attach an image.');
    }
    const image = rawImage ? validateImage(rawImage) : null;

    const post = await Post.create({
      author: req.user._id,
      authorUsername: req.user.username,
      text: rawText,
      image,
    });

    res.status(201).json({ post: post.toPublicJSON(req.user._id) });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/posts/:id/like (auth)
 * Toggles the current user's like. Two atomic updates so concurrent taps from
 * two devices cannot create duplicate likes.
 */
export async function toggleLike(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid post id.');

    const userId = req.user._id;
    let post = await Post.findOneAndUpdate(
      { _id: id, 'likes.user': userId },
      { $pull: { likes: { user: userId } } },
      { new: true }
    );

    let liked;
    if (post) {
      liked = false;
    } else {
      post = await Post.findOneAndUpdate(
        { _id: id, 'likes.user': { $ne: userId } },
        { $push: { likes: { user: userId, username: req.user.username } } },
        { new: true }
      );
      liked = true;
    }

    if (!post) throw new HttpError(404, 'Post not found.');

    res.json({
      liked,
      likesCount: post.likes.length,
      likedBy: post.likes.map((like) => like.username),
    });
  } catch (error) {
    next(error);
  }
}

/** POST /api/posts/:id/comments (auth) */
export async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid post id.');

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) throw new HttpError(400, 'Comment cannot be empty.');
    if (text.length > MAX_COMMENT) {
      throw new HttpError(400, `Comment must be ${MAX_COMMENT} characters or fewer.`);
    }

    const post = await Post.findByIdAndUpdate(
      id,
      { $push: { comments: { user: req.user._id, username: req.user.username, text } } },
      { new: true, runValidators: true }
    );
    if (!post) throw new HttpError(404, 'Post not found.');

    const comment = post.comments[post.comments.length - 1];

    res.status(201).json({
      comment: {
        id: comment._id.toString(),
        username: comment.username,
        text: comment.text,
        createdAt: comment.createdAt,
      },
      commentsCount: post.comments.length,
    });
  } catch (error) {
    next(error);
  }
}
