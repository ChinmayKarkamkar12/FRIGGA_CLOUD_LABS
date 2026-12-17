import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { ErrorMessage } from '../components/Feedback.jsx';
import { Field } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { useTitle } from '../hooks/useTitle.js';

export function LoginPage() {
  useTitle('Log in');
  const { login } = useAuth();
  const { state } = useLocation();
  const { submit, submitting, error, fieldErrors } = useSubmit(login);

  function handleSubmit(event) {
    event.preventDefault();
    submit(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <AuthLayout
      title="Log in"
      intro="See what is broken, who is on it and what happened last."
    >
      <form onSubmit={handleSubmit}>
        <ErrorMessage error={error} />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={fieldErrors.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={fieldErrors.password}
        />
        <button className="button" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p>
        New here?{' '}
        <Link to="/register" state={state}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
