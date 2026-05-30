import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { SESSION_COOKIE } from "./constants";

export type SessionData = { operator?: boolean };

// password ≥ 32 chars (iron-session). SESSION_SECRET (base64 32 bytes) = 44 chars.
const password = env.SESSION_SECRET ?? env.APP_ENCRYPTION_KEY ?? "";

export const sessionOptions: SessionOptions = {
  cookieName: SESSION_COOKIE,
  password,
  cookieOptions: {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}
