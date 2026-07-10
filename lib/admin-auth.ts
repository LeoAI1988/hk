export function parseAdminEmails(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string, configured = process.env.ADMIN_EMAILS): boolean {
  return parseAdminEmails(configured).includes(email.trim().toLowerCase());
}
