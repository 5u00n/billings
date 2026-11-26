import type { UserProfile } from '../types';

export function defaultPaymentOptions(profile: UserProfile): string {
  return [
    profile.bankName ? `Bank: ${profile.bankName}` : '',
    profile.accountNumber ? `A/C: ${profile.accountNumber}` : '',
    (profile.accountType || profile.bankName) ? `A/C Type: ${profile.accountType || 'Current Account'}` : '',
    profile.ifscCode ? `IFSC: ${profile.ifscCode}` : '',
    profile.upiId ? `UPI: ${profile.upiId}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

// Use the structured card for the standard profile details and the edited text for custom instructions.
export function customPaymentOptions(options: string | undefined, profile: UserProfile): string | undefined {
  if (options == null || options === defaultPaymentOptions(profile)) return undefined;
  return options.trim();
}
