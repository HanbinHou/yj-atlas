import { json, currentUser } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ user: null }, 200);
  return json({ user: { id: user.id, email: user.email, name: user.name, createdAt: user.created_at } }, 200);
}
