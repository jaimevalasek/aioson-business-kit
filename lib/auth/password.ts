import { hash, verify } from "@node-rs/argon2";

// argon2id é o algoritmo default do @node-rs/argon2 (architecture §6.2).
export function hashPassword(plain: string): Promise<string> {
  return hash(plain);
}

export function verifyPassword(hashStr: string, plain: string): Promise<boolean> {
  return verify(hashStr, plain);
}
