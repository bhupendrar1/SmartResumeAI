import { useEffect, useRef, useState } from 'react';
import Send from '@mui/icons-material/SendRounded';
import Spark from '@mui/icons-material/AutoAwesome';
import axios from '../../utils/axios';
import s from './Dashboard.module.css';

export default function Coach({ scanId }) {
  const [messages,setMessages] = useState([]);
  const [draft,setDraft] = useState('');
  const [pending,setPending] = useState('');
  const [error,setError] = useState('');
  const log = useRef(null);
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight; }, [pending,messages,error]);
  async function ask(question) {
    if (!question.trim() || pending) return;
    setPending(question);
    setDraft('');
    setError('');
    try {
      const {data} = await axios.post('/api/resume/chat', {
        message: question, scanId, history: messages.slice(-6).map(text => text.slice(0,2000))
      }, {timeout: 45000});
      if (!data.reply) throw new Error();
      setMessages(prev => [...prev,question,data.reply]);
    } catch (err) {
      setDraft(question);
      setError(err.response?.data?.error || 'Could not reach the coach. Retry in a moment.');
    } finally { setPending(''); }
  }
  return <section className={s.coach}>
    <h2><Spark/> Resume coach</h2>
    <small>{scanId ? 'Using your latest scan · New scans reset chat' : 'AI chat · Scan a resume for tailored feedback'}</small>
    <div ref={log} role="log" className={s.log}>
      <p>{scanId ? 'Want help turning your feedback into edits?' : 'Hi! Ask me about keywords, formatting or writing stronger bullet points.'}</p>
      {!messages.length && !pending && (scanId ? ['What should I fix first?', 'Explain my ATS score'] : ['How do I improve my ATS score?', 'Show me a strong project bullet']).map(q =>
        <button key={q} onClick={() => ask(q)}>{q}</button>)}
      {messages.map((text,i) => <p key={i} className={i%2 ? '' : s.mine}>{text}</p>)}
      {pending && <><p className={s.mine}>{pending}</p><p>Thinking…</p></>}
      {error && <p role="alert">{error}</p>}
    </div>
    <form onSubmit={e => { e.preventDefault(); ask(draft); }}>
      <input aria-label="Ask the resume coach" disabled={!!pending} placeholder="Ask a question…" value={draft} maxLength={1200} onChange={e => setDraft(e.target.value)}/>
      <button aria-label="Send" disabled={!draft.trim() || !!pending}><Send fontSize="small"/></button>
    </form>
  </section>;
}
