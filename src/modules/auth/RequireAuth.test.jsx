import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { RequireAuth } from './RequireAuth';
import { renderWithProviders, seedUser } from '../../test/utils';

function Login() {
  const { state } = useLocation();
  return <p>Логін, from={state?.from}</p>;
}

const tree = (
  <Routes>
    <Route path="/login" element={<Login />} />
    <Route
      path="/secret"
      element={
        <RequireAuth>
          <p>Секрет</p>
        </RequireAuth>
      }
    />
  </Routes>
);

describe('<RequireAuth />', () => {
  it('гостя перенаправляє на /login і передає звідки він прийшов', () => {
    renderWithProviders(tree, { route: '/secret' });
    expect(screen.queryByText('Секрет')).not.toBeInTheDocument();
    expect(screen.getByText('Логін, from=/secret')).toBeInTheDocument();
  });

  it('авторизованому показує вміст', () => {
    seedUser();
    renderWithProviders(tree, { route: '/secret' });
    expect(screen.getByText('Секрет')).toBeInTheDocument();
  });
});
