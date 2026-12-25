// The password becomes a key here, on the device; the server never gets the password.
// The same function as the sign-in pages of the accounts service: a change there needs the same change here.
const ROUNDS = 600_000;
const utf8 = (text: string) => new TextEncoder().encode(text);

export const usernameOf = (input: string): string => input.trim().toLowerCase();

/** About a second on an old phone. */
export async function keyOf(username: string, password: string): Promise<string> {
  const salt = await crypto.subtle.digest("SHA-256", utf8(`learn/1\n${usernameOf(username)}`));
  const secret = await crypto.subtle.importKey("raw", utf8(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, secret, 256));
  return btoa(String.fromCharCode(...bits)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
