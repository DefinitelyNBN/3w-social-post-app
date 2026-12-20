import mongoose from 'mongoose';

/**
 * Collection 1 of 2: `users`.
 *
 * The brief allows only two collections, so everything about a person lives on
 * this one document. Likes and comments therefore live inside the post that
 * they belong to (see Post.js) rather than in their own collections.
 */
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 24,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    // Never expose this field: `select: false` keeps it out of every query by
    // default, and login explicitly asks for it back.
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
  },
  { timestamps: true }
);

/** Shape that is safe to send to the client. */
userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    username: this.username,
    email: this.email,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
