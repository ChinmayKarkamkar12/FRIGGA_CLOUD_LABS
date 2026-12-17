import { Brand } from './Brand.jsx';

const ROUTE = [
  ['Open', 'Someone reports what broke'],
  ['Investigating', 'An owner looks into it and adds notes'],
  ['Resolved', 'The root cause is written down'],
  ['Closed', 'An admin signs it off'],
];

/** The form on one side, and what the app does on the other. */
export function AuthLayout({ title, intro, children }) {
  return (
    <div className="auth">
      <main className="auth-form">
        <h1>{title}</h1>
        <p className="muted">{intro}</p>
        {children}
      </main>
      <aside className="auth-route" aria-label="How an incident is handled">
        <Brand />
        <ol className="route">
          {ROUTE.map(([step, meaning]) => (
            <li key={step}>
              <strong>{step}</strong>
              <span>{meaning}</span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
