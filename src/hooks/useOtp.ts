import { useState } from 'react';
import authService, { getErrorMessage } from '@api/auth/auth.service';

// Step 1 of login and sign up: ask the backend to send an OTP to the number.
// The OTP is simulated for now (always 1234, no SMS); `simulated` lets the screen say so.
export const useOtp = () => {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [simulated, setSimulated] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (phone: string) => {
    setSending(true);
    setError(null);
    try {
      const res = await authService.requestOtp(phone);
      setSimulated(res.simulated);
      setSentTo(phone);
      return true;
    } catch (e) {
      setError(getErrorMessage(e, 'Could not send the OTP'));
      return false;
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setSentTo(null);
    setError(null);
  };

  return { sentTo, simulated, sending, error, send, reset };
};
