import { useRef, useState } from 'react';
import Close from '@mui/icons-material/Close';
import Chat from '@mui/icons-material/ChatBubbleRounded';
import { CoachContext } from './CoachContext';
import Coach from './Coach';
import s from './Dashboard.module.css';

export default function CoachDock({ children }) {
  const panel = useRef(null);
  const [scanId, setScanId] = useState(null);
  function open() {
    panel.current.showModal();
    panel.current.querySelector('input').focus();
  }
  return <CoachContext.Provider value={{ open, setScanId }}>
    {children}
    <button className={s.launcher} aria-haspopup="dialog" onClick={open}><Chat fontSize="small"/> Ask AI</button>
    <dialog ref={panel} aria-label="Resume coach" className={s.board + ' ' + s.panel}
      onClick={e => { if (e.target === panel.current) panel.current.close(); }}>
      <button className={s.dismiss} aria-label="Close chat" onClick={() => panel.current.close()}><Close/></button>
      <Coach key={scanId || 'general'} scanId={scanId}/>
    </dialog>
  </CoachContext.Provider>;
}
