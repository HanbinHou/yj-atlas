import { json, currentUser, phoneOnly } from '../../_lib/auth.js';

export async function onRequestGet({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ user: null }, 200);
  const mobile = phoneOnly(user.email);
  return json({ user: { id: user.id, email: mobile ? null : user.email, phoneOnly: mobile,
    name: user.name, createdAt: user.created_at } }, 200);
}
