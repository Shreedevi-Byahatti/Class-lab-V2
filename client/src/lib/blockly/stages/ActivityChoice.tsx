import type { ReactNode } from 'react';

/** A choice keeps its selection and verdict visible after submission. */
export function ActivityChoice({label, selected=false, verdict, disabled=false, onClick, children}: {
  label:string; selected?:boolean; verdict?:'correct'|'wrong'; disabled?:boolean;
  onClick:()=>void; children?:ReactNode;
}) {
  return <button type="button" className="activity-choice" aria-label={label}
    aria-pressed={selected} data-verdict={selected?verdict:undefined}
    disabled={disabled} onClick={onClick}>
    {children}<span className="choice-label">{label}</span>
    {selected&&<span className="choice-mark" aria-hidden>{verdict==='correct'?'✓':verdict==='wrong'?'↺':'●'}</span>}
  </button>;
}
