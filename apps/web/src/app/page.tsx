import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionCookie } from "better-auth/cookies";

export default async function Seite() {
  redirect(getSessionCookie(await headers()) ? "/start" : "/anmelden");
}
