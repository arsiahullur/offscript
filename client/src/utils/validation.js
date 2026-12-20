export function validateUpiId(value) {
  const upi = String(value || '').trim();
  if (!upi) return { valid: false, message: 'Enter a UPI ID.', value: upi };
  if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upi)) {
    return { valid: false, message: 'Use a format like name@bank.', value: upi };
  }
  return { valid: true, message: '', value: upi.toLowerCase() };
}

export function formatCardNumber(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function formatExpiry(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function passesLuhn(number) {
  let sum = 0;
  let double = false;
  for (let index = number.length - 1; index >= 0; index -= 1) {
    let digit = Number(number[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function detectCardNetwork(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return 'Mastercard';
  if (/^(60|65|81|508)/.test(digits)) return 'RuPay';
  return 'Card';
}

export function validateCardNumber(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return { valid: false, message: 'Enter your card number.', digits, network: 'Card' };
  if (digits.length < 13 || digits.length > 19) {
    return { valid: false, message: 'Card number should be 13–19 digits.', digits, network: detectCardNetwork(digits) };
  }
  if (!passesLuhn(digits)) {
    return { valid: false, message: 'That card number does not look right.', digits, network: detectCardNetwork(digits) };
  }
  return { valid: true, message: '', digits, network: detectCardNetwork(digits) };
}

export function validateExpiry(value, now = new Date()) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length !== 4) return { valid: false, message: 'Use MM/YY.' };
  const month = Number(digits.slice(0, 2));
  const year = 2000 + Number(digits.slice(2));
  if (month < 1 || month > 12) return { valid: false, message: 'Month should be 01–12.' };

  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  if (endOfMonth.getTime() < now.getTime()) return { valid: false, message: 'This card has expired.' };
  return { valid: true, message: '', month, year };
}

export function validateCvv(value) {
  const cvv = String(value || '').replace(/\D/g, '');
  if (!/^\d{3,4}$/.test(cvv)) return { valid: false, message: 'CVV should be 3 or 4 digits.' };
  return { valid: true, message: '' };
}

export function validatePincode(value) {
  const pincode = String(value || '').trim();
  if (!/^\d{6}$/.test(pincode)) return { valid: false, message: 'Enter a 6-digit PIN code.' };
  return { valid: true, message: '' };
}

export function validatePhone(value) {
  const phone = String(value || '').trim();
  if (!phone) return { valid: true, message: '' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { valid: false, message: 'Enter a valid 10-digit mobile number.' };
  return { valid: true, message: '' };
}

export function validateAddress(address) {
  const errors = {};
  if (!String(address?.fullName || '').trim()) errors.fullName = 'Enter a full name.';
  if (!String(address?.line1 || '').trim()) errors.line1 = 'Enter the street address.';
  if (!String(address?.city || '').trim()) errors.city = 'Enter the city.';
  if (!String(address?.state || '').trim()) errors.state = 'Enter the state.';
  if (!validatePincode(address?.pincode).valid) errors.pincode = 'Enter a 6-digit PIN code.';
  if (!validatePhone(address?.phone).valid) errors.phone = 'Enter a valid 10-digit mobile number.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function isPaymentFailureTrigger(method, upiId) {
  if (method !== 'upi') return false;
  return String(upiId || '').trim().toLowerCase() === 'fail@upi';
}
