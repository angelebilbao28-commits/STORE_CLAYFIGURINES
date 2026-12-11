import { mapCustomer, supabaseAdmin } from "../lib/supabase.js";

export function extractBearerToken(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return "";
  return header.slice(7).trim();
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ error: "Please sign in to continue." });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: "Your session has expired. Please sign in again." });
    }

    req.accessToken = token;
    req.user = data.user;
    req.customer = mapCustomer(data.user);
    return next();
  } catch (err) {
    return next(err);
  }
}
