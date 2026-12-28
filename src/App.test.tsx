import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { App } from './App';

it('shows the name of the app', () => {
  render(<App />);
  expect(screen.getByRole('heading')).toHaveTextContent('Material Received List');
});
