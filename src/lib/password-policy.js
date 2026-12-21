export const MIN_PASSWORD_LENGTH = 15;

const commonPasswords = new Set([
  "123456789012345", "1234567890123456", "passwordpassword",
  "password12345678", "qwertyuiopasdfgh", "iloveyouiloveyou",
]);

export function signupPasswordError(password, email) {
  if ([...password].length < MIN_PASSWORD_LENGTH) {
    return "Use at least " + MIN_PASSWORD_LENGTH + " characters.";
  }
  const value = password.trim().toLowerCase();
  if (!value || value === email || value === email.split("@")[0] ||
      commonPasswords.has(value) || new Set(value).size === 1) {
    return "Choose a less predictable passphrase unrelated to your email.";
  }
  return null;
}
