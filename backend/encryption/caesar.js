/**
 * caesar.js
 * ---------
 * Caesar Cipher implementation for symmetric message encryption.
 *
 * The Caesar Cipher is a substitution cipher where each letter in the
 * plaintext is shifted a fixed number of positions down the alphabet.
 *
 * Example (shift = 3):
 *   'A' → 'D'   'Z' → 'C' (wraps around)
 *   'a' → 'd'   'z' → 'c'
 *   '3' → '6'   '9' → '2' (digits also shifted mod 10)
 *   '!' → '!'   (symbols preserved as-is)
 *
 * The SAME shift value must be used for both encryption and decryption.
 * Decryption is simply encryption with the NEGATIVE shift.
 */

/**
 * Shifts a single character by the given amount within its character class.
 *
 * @param {string} char    - The character to shift
 * @param {number} shift   - The number of positions to shift (can be negative)
 * @param {number} base    - ASCII code of the first character in the set (e.g. 'A' = 65, 'a' = 97, '0' = 48)
 * @param {number} modulus - Size of the character set (26 for letters, 10 for digits)
 * @returns {string}       - The shifted character
 */
function shiftChar(char, shift, base, modulus) {
  // Convert char to 0-based index within its set
  const index = char.charCodeAt(0) - base;

  // Apply shift with modulo to wrap around the character set.
  // The extra + modulus before the final % prevents negative remainder issues.
  const shiftedIndex = ((index + shift) % modulus + modulus) % modulus;

  // Convert back to a character using the base offset
  return String.fromCharCode(shiftedIndex + base);
}

/**
 * Encrypts a plaintext message using the Caesar Cipher.
 *
 * @param {string} message - The plaintext message to encrypt
 * @param {number} shift   - The number of positions to shift (0–25 recommended for letters)
 * @returns {string}       - The encrypted ciphertext
 */
function encrypt(message, shift) {
  if (typeof message !== 'string') {
    throw new TypeError('Message must be a string');
  }

  // Normalize shift to a positive integer to avoid large or negative shifts
  const normalizedShift = ((shift % 26) + 26) % 26;

  return message
    .split('')
    .map((char) => {
      if (char >= 'A' && char <= 'Z') {
        // Uppercase letter: shift within A–Z (base 65, mod 26)
        return shiftChar(char, normalizedShift, 65, 26);
      } else if (char >= 'a' && char <= 'z') {
        // Lowercase letter: shift within a–z (base 97, mod 26)
        return shiftChar(char, normalizedShift, 97, 26);
      } else if (char >= '0' && char <= '9') {
        // Digit: shift within 0–9 (base 48, mod 10)
        return shiftChar(char, normalizedShift, 48, 10);
      } else {
        // Non-alphanumeric characters (spaces, punctuation, symbols) are preserved
        return char;
      }
    })
    .join('');
}

/**
 * Decrypts a Caesar Cipher ciphertext back to plaintext.
 *
 * Decryption is the inverse of encryption: we apply a negative shift.
 * This is equivalent to shifting backwards by the same amount.
 *
 * @param {string} ciphertext - The encrypted ciphertext to decrypt
 * @param {number} shift      - The same shift value used to encrypt the message
 * @returns {string}          - The decrypted plaintext
 */
function decrypt(ciphertext, shift) {
  // Decrypting = encrypting with the opposite (negative) shift
  return encrypt(ciphertext, -shift);
}

module.exports = { encrypt, decrypt };
