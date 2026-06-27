// Small helpers for generating link IDs and secret tokens.
// Uses Web Crypto, which is available in the Node runtime used by Route Handlers.

const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"; // no easily-confused chars

export function shortId(len = 8) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

export function token() {
  // 256 bits of randomness, hex encoded.
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
