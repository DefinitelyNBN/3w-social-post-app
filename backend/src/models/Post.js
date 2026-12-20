import mongoose from 'mongoose';

/**
 * Collection 2 of 2: `posts`.
 *
 * Likes and comments are embedded subdocuments. That keeps the app inside the
 * two-collection limit from the brief and means a like/comment is a single
 * atomic document update instead of a cross-collection transaction.
 *
 * The username is copied onto each like/comment so the feed can show "who liked
 * this" without an extra lookup per post.
 */
const likeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorUsername: { type: String, required: true },
    text: { type: String, trim: true, maxlength: 1000, default: '' },
    // Compressed image as a base64 data URL (see utils/validation.js).
    image: { type: String, default: null },
    likes: { type: [likeSchema], default: [] },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true }
);

// Feed pagination walks newest-first on (createdAt, _id).
postSchema.index({ createdAt: -1, _id: -1 });

// The brief: "Both fields should not be mandatory (either one is enough)."
// Which also means at least one of them must be present.
postSchema.pre('validate', function requireContent(next) {
  const hasText = typeof this.text === 'string' && this.text.trim().length > 0;
  const hasImage = Boolean(this.image);
  if (!hasText && !hasImage) {
    this.invalidate('text', 'A post needs text, an image, or both.');
  }
  next();
});

/** Shape sent to the client. `viewerId` decides the "liked by me" flag. */
postSchema.methods.toPublicJSON = function toPublicJSON(viewerId) {
  const viewer = viewerId ? String(viewerId) : null;
  return {
    id: this._id.toString(),
    text: this.text,
    image: this.image,
    author: { id: this.author.toString(), username: this.authorUsername },
    likesCount: this.likes.length,
    likedBy: this.likes.map((like) => like.username),
    likedByMe: viewer ? this.likes.some((like) => String(like.user) === viewer) : false,
    commentsCount: this.comments.length,
    comments: this.comments.map((comment) => ({
      id: comment._id.toString(),
      username: comment.username,
      text: comment.text,
      createdAt: comment.createdAt,
    })),
    createdAt: this.createdAt,
  };
};

export const Post = mongoose.model('Post', postSchema);
