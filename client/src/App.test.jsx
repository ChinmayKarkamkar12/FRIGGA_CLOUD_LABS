import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { App } from './App.jsx';

it('shows the app name', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Incident Tracker' })).toBeInTheDocument();
});
