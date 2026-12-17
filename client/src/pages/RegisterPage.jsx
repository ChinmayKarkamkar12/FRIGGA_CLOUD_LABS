import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { ErrorMessage } from '../components/Feedback.jsx';
import { Field } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { useTitle } from '../hooks/useTitle.js';

export function RegisterPage() {
  useTitle('Create an account');
  const { register } = useAuth();
  const { state } = useLocation();
  const { submit, submitting, error, fieldErrors } = useSubmit(register);

  function handleSubmit(event) {
    event.preventDefault();
    submit(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <AuthLayout
      title="Create an account"
      intro="New accounts are members. Only an admin can close or delete incidents."
    >
      <form onSubmit={handleSubmit}>
        <ErrorMessage error={error} />
        <Field
          label="Name"
          name="name"
          autoComplete="name"
          maxLength={80}
          required
          error={fieldErrors.name}
        />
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
          autoComplete="new-password"
          minLength={8}
          required
          hint="At least 8 characters"
          error={fieldErrors.password}
        />
        <button className="button" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p>
        Already have an account?{' '}
        <Link to="/login" state={state}>
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
