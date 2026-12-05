import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthForm } from '@/components/AuthForm';

const fetchMock = jest.fn();
beforeEach(() => { fetchMock.mockReset(); global.fetch = fetchMock; });

describe('form validation', () => {
  it('login form shows field errors and does not call the server', async () => {
    render(<AuthForm mode="login" />);
    await userEvent.type(screen.getByLabelText('E-mail'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter a valid e-mail address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('registration form enforces the password length', async () => {
    render(<AuthForm mode="register" />);
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create company' }));
    expect(screen.getByText('Password needs at least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('Company name needs at least 2 characters')).toBeInTheDocument();
  });

  it('shows the server error inline', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect e-mail or password' } }) });
    render(<AuthForm mode="login" />);
    await userEvent.type(screen.getByLabelText('E-mail'), 'agent@acme.test');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Incorrect e-mail or password'));
  });
});
