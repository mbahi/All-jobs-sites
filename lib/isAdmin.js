// Simple allowlist-based admin check — no roles table needed for v1.
// ADMIN_EMAILS is a comma-separated list of auth user emails, server-only.
export function isAdminEmail(email) {
  const list = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
}
