import { useContext, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth';
import { auth, provider } from '../../utils/firebase';
import { AuthContext } from '../../utils/AuthContext';
import axios from '../../utils/axios';
import Spark from '@mui/icons-material/AutoAwesome';
import Arrow from '@mui/icons-material/ArrowForward';
import File from '@mui/icons-material/DescriptionOutlined';
import Check from '@mui/icons-material/CheckCircle';
import Google from '@mui/icons-material/Google';
import Close from '@mui/icons-material/Close';
import Search from '@mui/icons-material/ManageSearch';
import Target from '@mui/icons-material/TrackChanges';
import './landing.css';

const examples = [
  ['Skills', 'React', 'TypeScript', 'CSS', 'Testing', 'Add a testing tool you used to a project description.'],
  ['Experience', 'Projects', 'Ownership', 'Impact', 'Metrics', 'Show how much faster the page loaded after your changes.'],
  ['Formatting', 'Headings', 'Dates', 'Spacing', 'Columns', 'Use a single column so scanners can read sections in order.'],
];
const steps = [
  [File, 'Upload your resume', 'Choose a text-based PDF up to 5 MB.'],
  [Search, 'Paste the job description', 'Include the responsibilities and skills the employer lists.'],
  [Target, 'Review your results', 'Check your match score, spot missing skills and plan your edits.'],
];
const titles = { login: 'Welcome back', register: 'Create your account', reset: 'Reset your password' };
const errors = {
  'auth/email-already-in-use': 'This email is registered. Log in or reset your password.',
  'auth/invalid-credential': 'Check your email and password and try again.',
  'auth/too-many-requests': 'Too many attempts. Please wait before trying again.',
  'auth/operation-not-allowed': 'This sign-in method is disabled in Firebase.',
  'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
  'auth/network-request-failed': 'Check your internet connection and retry.',
  'auth/password-does-not-meet-requirements': 'Try a longer password with uppercase, lowercase, numbers and symbols.',
};

export default function Login() {
  const { loginUser, isLogin } = useContext(AuthContext);
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [tab, setTab] = useState(0);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const register = mode === 'register';
  const reset = mode === 'reset';
  const sample = examples[tab];

  function open(next, notice = '') {
    setMode(next);
    setVisible(false);
    setMessage(notice);
    dialog.current.showModal();
  }

  async function submit(event, method = mode) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(dialog.current.querySelector('form'));
    const password = data.get('password');
    const address = email.trim();
    setBusy(true);
    setMessage('');
    let created = false;
    try {
      if (method === 'reset') {
        await sendPasswordResetEmail(auth, address);
        return open('login', 'If an account exists, check your inbox for a reset link.');
      }
      const demo = method.startsWith('demo-');
      let name = method === 'demo-admin' ? 'Recruiter Admin' : 'Demo Candidate';
      let photoUrl = '';
      let token = method;
      if (!demo) {
        let user;
        if (method === 'register') {
          name = data.get('name').trim();
          if (!name) return setMessage('Enter your name.');
          if (password !== data.get('confirm')) return setMessage('Passwords do not match.');
          ({ user } = await createUserWithEmailAndPassword(auth, address, password));
          created = true;
          await updateProfile(user, { displayName: name });
        } else {
          ({ user } = method === 'google' ? await signInWithPopup(auth, provider)
            : await signInWithEmailAndPassword(auth, address, password));
        }
        if (!user.emailVerified) {
          await sendEmailVerification(user);
          return open('login', 'Verification email sent. Open the link, then log in. Check spam if needed.');
        }
        token = await user.getIdToken(true);
        name = user.displayName || user.email.split('@')[0];
        photoUrl = user.photoURL || '';
      }
      const response = await axios.post('/api/user/register', { name, photoUrl }, {
        headers: { Authorization: 'Bearer ' + token },
      });
      loginUser(response.data.user, token);
      navigate(method === 'demo-admin' ? '/admin' : '/dashboard');
    } catch (err) {
      if (created) return open('login', 'Account created. Log in to request a new verification email.');
      setMessage(errors[err.code] || err.response?.data?.error ||
        (err.isAxiosError ? 'Cannot connect to the resume server. Try again.' : 'Unable to continue. Check your details and retry.'));
    } finally {
      setBusy(false);
    }
  }

  const start = () => isLogin ? navigate('/dashboard') : open('register');
  return <main className="landing">
    <header><nav>
      <strong className="brand"><span><File /></span>ResumeScore<span>AI</span></strong>
      <a href="#steps">How it works</a><a href="#report">Sample report</a>
      {!isLogin && <button className="plain" onClick={() => open('login')}>Log in</button>}
      <button className="primary" onClick={start}>{isLogin ? 'Dashboard' : 'Get started'} <Arrow /></button>
    </nav></header>
    <section className="hero">
      <div className="pitch">
        <span className="badge"><Spark /> AI resume checker</span>
        <h1>See how your<br/>resume <em>matches.</em></h1>
        <p>Compare your resume with a job description. Get an ATS score, find missing keywords and see exactly where to improve.</p>
        <button className="primary" onClick={start}>{isLogin ? 'Open dashboard' : 'Check my resume'} <Arrow /></button>
        <a href="#steps">How it works ↓</a>
        <small>PDF up to 5 MB · Save and compare past scans</small>
      </div>
      <article id="report" aria-label="Interactive sample report">
        <div className="reportHead"><span><File /></span><div><b>Frontend Developer</b><small>Alex_Morgan.pdf</small></div><label>Sample</label></div>
        <div className="scores"><div className="ring"><b>86<small>/100</small></b></div>
          <div><strong>Strong match</strong><small>ATS score · 92%</small><div className="bar"/></div>
        </div>
        <div className="switch">{examples.map(([title], i) => <button key={title} aria-pressed={i === tab} onClick={() => setTab(i)}>{title}</button>)}</div>
        <div aria-live="polite">
          <div className="tags">{sample.slice(1,5).map((item,i) => <span key={item}>{i < 3 ? <Check /> : '+'} {item}</span>)}</div>
          <div className="tip"><Spark />{sample[5]}</div>
        </div>
      </article>
    </section>
    <section id="steps"><h2>How it works</h2><div>{steps.map(([Icon,title,copy]) => <div key={title}><Icon/><h3>{title}</h3><p>{copy}</p></div>)}</div></section>
    <dialog ref={dialog} aria-labelledby="auth-title" onCancel={e => { if (busy) e.preventDefault(); }} onClose={() => { dialog.current.querySelector('form').reset(); setVisible(false); }}>
      <button className="close" aria-label="Close" disabled={busy} onClick={() => dialog.current.close()}><Close /></button>
      <h2 id="auth-title">{titles[mode]}</h2>
      <form key={mode} onSubmit={submit}>
        <fieldset disabled={busy}>
          {register && <label>Full name<input name="name" autoComplete="name" required maxLength={80}/></label>}
          <label>Email address<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}/></label>
          {!reset && <>
            <label>Password<input name="password" type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} placeholder={register ? 'At least 8 characters' : ''}/></label>
            {register && <label>Confirm password<input name="confirm" type={visible ? 'text' : 'password'} autoComplete="new-password" required/></label>}
            <div className="options"><button type="button" onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'} password</button>
              {!register && <button type="button" onClick={() => open('reset')}>Forgot password?</button>}</div>
          </>}
          {message && <p role="status">{message}</p>}
          <button className="primary">{busy ? 'Please wait…' : reset ? 'Send reset link' : register ? 'Create account' : 'Log in'}</button>
          {!reset && <button className="google" type="button" onClick={e => submit(e,'google')}><Google/> Continue with Google</button>}
          <button type="button" onClick={() => open(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'New here? Create an account' : 'Back to login'}</button>
          {import.meta.env.VITE_ENABLE_DEMO === 'true' && !reset && <div className="options">
            <button type="button" onClick={e => submit(e,'demo-user')}>Candidate demo</button>
            <button type="button" onClick={e => submit(e,'demo-admin')}>Recruiter demo</button>
          </div>}
        </fieldset>
      </form>
    </dialog>
  </main>;
}
