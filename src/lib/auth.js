import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SECRET = new TextEncoder().encode(process.env.AUTH_SECRET); // сгенерируй: openssl rand -base64 32
const COOKIE = "session";

export async function createSession(userId, role) {
  const token = await new SignJWT({ uid: userId, role })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(SECRET);

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession() {
  try {
    const { payload } = await jwtVerify(
      (await cookies()).get(COOKIE)?.value ?? "",
      SECRET,
    );
    return payload; // { uid, role }
  } catch {
    return null;
  }
}
