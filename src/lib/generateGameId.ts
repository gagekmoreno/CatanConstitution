const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateGameId(): string {
  let id = '';
  const array = new Uint8Array(6);
  crypto.getRandomValues(array);
  for (const byte of array) {
    id += CHARS[byte % CHARS.length];
  }
  return id;
}
