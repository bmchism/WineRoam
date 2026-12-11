// Invites and recaps open in the sender's own mail or text app. Nothing is sent
// from our servers, so there are no provider keys and nothing a stranger can abuse.
const MAX_BODY = 1800; // long mailto/sms links get cut off or refused by some apps

const clip = (s: string) => encodeURIComponent(s.length > MAX_BODY ? `${s.slice(0, MAX_BODY)}...` : s);
const address = (s: string) => encodeURIComponent(s.trim()).replace(/%40/g, "@").replace(/%2B/g, "+");

export const mailtoUrl = (to: string, subject: string, body: string) =>
  `mailto:${address(to)}?subject=${encodeURIComponent(subject)}&body=${clip(body)}`;

// "?&body=" is the form both iOS and Android accept.
export const smsUrl = (to: string, body: string) => `sms:${address(to.replace(/[^+\d]/g, ""))}?&body=${clip(body)}`;
