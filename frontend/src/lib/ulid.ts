const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Generate a 26-character monotonic-friendly Crockford Base32 ULID. */
export function createUlid(nowMs: number = Date.now()): string {
  let time = Math.max(0, Math.floor(nowMs));
  const timeChars = Array<string>(10);
  for (let i = 9; i >= 0; i--) {
    timeChars[i] = CROCKFORD[time % 32];
    time = Math.floor(time / 32);
  }

  const randBytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < 16; i++) {
      randBytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let randStr = "";
  for (let i = 0; i < 16; i++) {
    randStr += CROCKFORD[randBytes[i] % 32];
  }

  return timeChars.join("") + randStr;
}
