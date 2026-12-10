import { getObject } from "@/modules/files/storage";
import { AVATAR_KEY_PATTERN } from "@/modules/profiles/avatar-url";

/**
 * GET /media/avatars/<random>.webp — serves processed avatars from private storage.
 * Keys are random and never reused, so responses can be cached as immutable.
 */
export async function GET(_request: Request, ctx: RouteContext<"/media/avatars/[key]">) {
  const { key } = await ctx.params;
  if (!AVATAR_KEY_PATTERN.test(key)) return new Response("Not found", { status: 404 });

  const object = await getObject(`avatars/${key}`);
  if (!object) return new Response("Not found", { status: 404 });

  return new Response(object.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
