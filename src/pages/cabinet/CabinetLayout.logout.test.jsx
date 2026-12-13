import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { CabinetLayout } from './CabinetLayout';
import { LocationDisplay, TEST_USER } from '../../test/utils';

const logout = vi.fn();
vi.mock('../../modules/auth/AuthContext', () => ({
  useAuth: () => ({ user: TEST_USER, logout }),
}));
vi.mock('../../modules/account/AccountContext', () => ({
  useAccount: () => ({ orders: [], favorites: [] }),
}));

describe('<CabinetLayout /> — вихід', () => {
  it('«Вийти з акаунта» викликає logout і веде на головну', async () => {
    render(
      <MemoryRouter initialEntries={['/cabinet']}>
        <Routes>
          <Route path="/cabinet" element={<CabinetLayout />} />
          <Route path="/" element={<p>Головна</p>} />
        </Routes>
        <LocationDisplay />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Вийти з акаунта' }));
    expect(logout).toHaveBeenCalledOnce();
    expect(screen.getByText('Головна')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
  });
});
