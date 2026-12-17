import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { STATUSES } from '../utils/incidentOptions.js';
import { ProgressLine } from './ProgressLine.jsx';

describe('ProgressLine', () => {
  it.each(STATUSES)('marks %s as the current step', (status) => {
    render(<ProgressLine status={status} />);
    const steps = screen.getAllByRole('listitem');
    expect(steps.map((step) => step.textContent)).toEqual(STATUSES);

    const current = steps.filter((step) => step.getAttribute('aria-current') === 'step');
    expect(current.map((step) => step.textContent)).toEqual([status]);
    expect(steps.filter((step) => step.classList.contains('passed'))).toHaveLength(
      STATUSES.indexOf(status),
    );
  });
});
