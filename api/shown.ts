// "Is it on the TV yet?" for the submit page.
//
//   POST /api/shown  { id }  (Authorization: Bearer <read or write token>)  the TV: this picture is on screen
//   GET  /api/shown?id=<id>                                                  -> { shown: boolean }
import { auth, json, markShown, validId, wasShown } from "./_lib/art.js";

export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!validId(id)) return json({ error: "id is required" }, 400);
  return json({ shown: await wasShown(id) });
}

export async function POST(request: Request): Promise<Response> {
  if (!auth(request, false)) return json({ error: "unauthorized" }, 401);
  let body: { id?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "send JSON: { id }" }, 400);
  }
  const id = body.id ?? "";
  if (!validId(id)) return json({ error: "id is required" }, 400);
  await markShown(id);
  return json({ shown: true });
}
