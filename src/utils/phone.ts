import { PhoneNumberValue } from '@components/PhoneNumberInput';

// Backend rule: a 10 digit Indian mobile starting with 6, 7, 8 or 9, plus the demo number 1234567890.
export const DEMO_PHONE = '1234567890';
export const isIndianMobile = (number: string) => /^[6-9]\d{9}$/.test(number) || number === DEMO_PHONE;

export const OTP_LENGTH = 4;

export const toE164 = (v: PhoneNumberValue) => `${v.countryCode}${v.number}`;
