import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { compressImage } from '../lib/image.js';
import Avatar from './Avatar.jsx';
import { ImageIcon } from './Icons.jsx';
import { useToast } from './Toast.jsx';

const MAX_TEXT = 1000;

/** "Create post" card at the top of the feed. */
export default function Composer({ onCreated }) {
  const { user, token } = useAuth();
  const toast = useToast();
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const fileRef = useRef(null);

  if (!user) {
    return (
      <section className="card composer composer-guest">
        <p>Join the conversation — sign up to post, like and comment.</p>
        <div className="guest-actions">
          <Link to="/signup" className="btn btn-primary">
            Create account
          </Link>
          <Link to="/login" className="btn btn-ghost">
            I already have one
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
    } catch (error) {
      toast(error.message);
    } finally {
      setCompressing(false);
      // Allow re-picking the same file.
      event.target.value = '';
    }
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
      toast('Post published', 'success');
    } catch (error) {
      toast(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card composer" onSubmit={handleSubmit}>
      <div className="composer-top">
        <Avatar username={user.username} size={42} />
        <textarea
          className="composer-input"
          placeholder={`What's on your mind, ${user.username}?`}
          value={text}
          maxLength={MAX_TEXT}
          rows={2}
          onChange={(event) => {
            setText(event.target.value);
            // Grow with the content instead of showing a drag handle.
            event.target.style.height = 'auto';
            event.target.style.height = `${event.target.scrollHeight}px`;
          }}
        />
      </div>

      {image && (
        <div className="composer-preview">
          <img src={image} alt="Selected upload preview" />
          <button type="button" className="preview-remove" onClick={() => setImage(null)} aria-label="Remove image">
            ×
          </button>
        </div>
      )}

      <div className="composer-actions">
        <div className="composer-tools">
          <button
            type="button"
            className="tool-btn"
            onClick={() => fileRef.current?.click()}
            disabled={compressing}
          >
            <ImageIcon />
            <span>{compressing ? 'Optimising…' : image ? 'Change image' : 'Image'}</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
          <span className="char-count">{text.length}/{MAX_TEXT}</span>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy || compressing}>
          {busy ? 'Posting…' : 'Post'}
        </button>
      </div>
    </form>
  );
}
