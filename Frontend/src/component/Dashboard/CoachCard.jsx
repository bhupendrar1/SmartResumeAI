import { useContext } from 'react';
import { CoachContext } from './CoachContext';
import s from './Dashboard.module.css';

function tilt(event) {
  if (event.pointerType !== 'mouse') return;
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--yaw', ((event.clientX - rect.left) / rect.width - 0.5) * 30 + 'deg');
  card.style.setProperty('--pitch', (0.5 - (event.clientY - rect.top) / rect.height) * 22 + 'deg');
}

export default function CoachCard() {
  const { open } = useContext(CoachContext);
  return <section className={s.studio} onPointerMove={tilt} onPointerLeave={e => {
    e.currentTarget.style.removeProperty('--yaw');
    e.currentTarget.style.removeProperty('--pitch');
  }}>
    <div className={s.stage} aria-hidden="true">
      <div className={s.bot}>
        <div className={s.shell}><div className={s.face}><i/><i/></div></div>
        <div className={s.body}/>
        <span>✦</span><span>✦</span>
      </div>
    </div>
    <h2>AI resume coach</h2>
    <p>Ask about your score, missing skills or how to rewrite a bullet point.</p>
    <button onClick={open}>Open chat →</button>
  </section>;
}
