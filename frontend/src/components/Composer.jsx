import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { compressImage } from '../lib/image.js';
import { CheckIcon, ImageIcon, SendIcon, SmileIcon, StarIcon } from './Icons.jsx';
import { useToast } from './Toast.jsx';

const MAX_TEXT = 1000;
const QUICK_EMOJIS = ['😀', '😊', '😂', '❤️', '👍', '🙏', '🔥', '😎'];

/** "Create Post" card at the top of the feed. */
export default function Composer({ onCreated, postedToday = false, inputRef }) {
  const { user, token } = useAuth();
  const toast = useToast();
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [mode, setMode] = useState('text');
  const [showEmoji, setShowEmoji] = useState(false);
  const [busy, setBusy] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const fileRef = useRef(null);
  const localTextRef = useRef(null);
  const textAreaRef = inputRef || localTextRef;

  if (!user) {
    return (
      <section className="card composer composer-guest" id="composer-section">
        <div className="composer-header">
          <h2 className="composer-title">Create Post</h2>
          <span className="guest-pill">Public Feed</span>
        </div>
        <div className="reward-hint-strip amber">
          <span className="hint-star" aria-hidden="true">
            <StarIcon size={13} />
          </span>
          <span>Sign up to publish posts, earn points, like &amp; comment!</span>
        </div>
        <div className="guest-actions">
          <Link to="/signup" className="btn btn-primary btn-sm">
            Create account
          </Link>
          <Link to="/login" className="btn btn-ghost btn-sm">
            Log in
          </Link>
        </div>
      </section>
    );
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const dataUrl = await compressImage(file);
      setImage(dataUrl);
      setMode('photo');
    } catch (error) {
      toast(error.message);
    } finally {
      setCompressing(false);
      event.target.value = '';
    }
  }

  function insertEmoji(emoji) {
    setText((current) => {
      if (current.length + emoji.length > MAX_TEXT) return current;
      return `${current}${emoji}`;
    });
    setShowEmoji(false);
    textAreaRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed && !image) {
      toast('Write something or attach an image first.');
      return;
    }
    setBusy(true);
    try {
      const data = await api.createPost({ text: trimmed, image }, token);
      onCreated(data.post);
      setText('');
      setImage(null);
      setMode('text');
      setShowEmoji(false);
      if (textAreaRef.current) textAreaRef.current.style.height = 'auto';
      toast(postedToday ? 'Post published' : 'Post published (+100 pts)', 'success');
    } catch (error) {
      toast(error.message);
    } finally {
      setBusy(false);
    }
  }

  const canPost = (text.trim().length > 0 || Boolean(image)) && !busy && !compressing;

  return (
    <form className="card composer" id="composer-section" onSubmit={handleSubmit}>
      <div className="composer-header">
        <h2 className="composer-title">Create Post</h2>
        <div className="segmented-toggle" role="group" aria-label="Post type">
          <button
            type="button"
            className={`seg-btn ${mode === 'text' ? 'active' : ''}`}
            onClick={() => {
              setMode('text');
              textAreaRef.current?.focus();
            }}
          >
            Text
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === 'photo' ? 'active' : ''}`}
            onClick={() => {
              setMode('photo');
              if (!image) fileRef.current?.click();
            }}
          >
            Photo
          </button>
        </div>
      </div>

      <div className={`reward-hint-strip ${postedToday ? 'emerald' : 'amber'}`}>
        <span className="hint-star" aria-hidden="true">
          {postedToday ? <CheckIcon size={13} /> : <StarIcon size={13} />}
        </span>
        <span>
          {postedToday
            ? 'Daily bonus claimed! Keep sharing with the community.'
            : 'First post of the day gets +100 Points!'}
        </span>
      </div>

      <textarea
        ref={textAreaRef}
        id="post-text"
        name="text"
        className="composer-input"
        placeholder="What's on your mind?"
        value={text}
        maxLength={MAX_TEXT}
        rows={2}
        onChange={(event) => {
          setText(event.target.value);
          event.target.style.height = 'auto';
          event.target.style.height = `${event.target.scrollHeight}px`;
        }}
      />

      {image && (
        <div className="composer-preview">
          <img src={image} alt="Selected upload preview" />
          <button
            type="button"
            className="preview-remove"
            onClick={() => {
              setImage(null);
              setMode('text');
            }}
            aria-label="Remove image"
          >
            ×
          </button>
        </div>
      )}

      {showEmoji && (
        <div className="emoji-picker" role="group" aria-label="Quick emojis">
          {QUICK_EMOJIS.map((emoji) => (
            <button key={emoji} type="button" className="emoji-btn" onClick={() => insertEmoji(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      )}

      <div className="composer-actions">
        <div className="composer-tools">
          <button
            type="button"
            className="composer-icon-btn"
            onClick={() => fileRef.current?.click()}
            disabled={compressing}
            title={image ? 'Change image' : 'Attach image'}
            aria-label={image ? 'Change image' : 'Attach image'}
          >
            <ImageIcon size={20} />
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />

          <button
            type="button"
            className={`composer-icon-btn ${showEmoji ? 'active' : ''}`}
            onClick={() => setShowEmoji((open) => !open)}
            title="Add emoji"
            aria-label="Add emoji"
          >
            <SmileIcon size={20} />
          </button>

          <span className="char-count">
            {compressing ? 'Optimising…' : `${text.length}/${MAX_TEXT}`}
          </span>
        </div>

        <button type="submit" className={`btn-post-pill ${canPost ? 'ready' : ''}`} disabled={busy || compressing}>
          <SendIcon size={15} />
          <span>{busy ? 'Posting…' : 'Post'}</span>
        </button>
      </div>
    </form>
  );
}
