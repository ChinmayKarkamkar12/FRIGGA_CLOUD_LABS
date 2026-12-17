import { STATUSES } from '../utils/incidentOptions.js';

const stopClass = (index, current) => {
  if (index < current) return 'passed';
  return index === current ? 'current' : undefined;
};

/** The four workflow steps as stops on a route, filled up to the current one. */
export function ProgressLine({ status }) {
  const current = STATUSES.indexOf(status);
  return (
    <ol className="progress" aria-label="Progress">
      {STATUSES.map((step, index) => (
        <li
          key={step}
          className={stopClass(index, current)}
          aria-current={index === current ? 'step' : undefined}
        >
          {step}
        </li>
      ))}
    </ol>
  );
}

/** A small version for tables. Decorative: show the status in words beside it. */
export function MiniProgress({ status }) {
  const current = STATUSES.indexOf(status);
  return (
    <span className="mini-progress" aria-hidden="true">
      {STATUSES.map((step, index) => (
        <span key={step} className={stopClass(index, current)} />
      ))}
    </span>
  );
}
