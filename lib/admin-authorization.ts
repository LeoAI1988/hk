import { env } from "cloudflare:workers";
import { isAdminEmail } from "./admin-auth";

export function isRuntimeAdminEmail(email: string): boolean {
  const bindings = env as unknown as { ADMIN_EMAILS?: string };
  return isAdminEmail(email, bindings.ADMIN_EMAILS ?? process.env.ADMIN_EMAILS);
}
