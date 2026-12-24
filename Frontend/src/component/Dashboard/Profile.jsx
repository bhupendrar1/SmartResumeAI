import { useState } from 'react';
import s from './Dashboard.module.css';

export default function Profile({ user }) {
  const key = 'avatar:' + user._id;
  const [photo, setPhoto] = useState(() => localStorage.getItem(key));
  const [failed, setFailed] = useState('');
  const [error, setError] = useState('');
  const src = photo || user.photoUrl;
  const name = user.name || user.email || 'User';
  async function choose(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    setError('');
    try {
      if (file.size > 5242880 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error();
      const image = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const size = Math.min(image.width, image.height);
      canvas.getContext('2d').drawImage(image, (image.width-size)/2, (image.height-size)/2, size,size,0,0,256,256);
      image.close();
      const url = canvas.toDataURL('image/jpeg', 0.86);
      localStorage.setItem(key,url);
      setPhoto(url);
    } catch {
      setError('Could not save photo. Choose a JPG, PNG or WebP up to 5 MB and allow browser storage.');
    }
  }
  return <section>
    <div className={s.profile}>
      <div className={s.avatar}>
        {src && failed !== src ? <img src={src} referrerPolicy="no-referrer" alt={name} onError={() => setFailed(src)}/>
          : name.trim().split(/\s+/).slice(0,2).map(part => part[0]).join('').toUpperCase()}
      </div>
      <div><strong>{name}</strong><small>{user.email}</small>
        <label className={s.link}>Change photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={choose}/></label>
        {photo && <button className={s.link} onClick={() => {localStorage.removeItem(key); setPhoto(null);}}>Remove</button>}
      </div>
    </div>
    {photo && <small>Custom photo saved in this browser.</small>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
