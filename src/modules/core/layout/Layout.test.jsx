import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from './Layout';
import { renderWithProviders } from '../../../test/utils';

describe('<Layout />', () => {
  it('обгортає сторінку шапкою та підвалом', () => {
    renderWithProviders(
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<p>Вміст сторінки</p>} />
        </Route>
      </Routes>,
    );
    expect(screen.getByRole('banner')).toBeInTheDocument(); // header
    expect(screen.getByRole('main')).toHaveTextContent('Вміст сторінки');
    expect(screen.getByRole('contentinfo')).toBeInTheDocument(); // footer
  });
});
