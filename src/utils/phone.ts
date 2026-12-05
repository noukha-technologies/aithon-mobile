import { PhoneNumberValue } from '@components/PhoneNumberInput';

// Backend rule: a 10 digit Indian mobile starting with 6, 7, 8 or 9.
export const isIndianMobile = (number: string) => /^[6-9]\d{9}$/.test(number);

export const toE164 = (v: PhoneNumberValue) => `${v.countryCode}${v.number}`;
