/** Public URL for a stored avatar key ("avatars/<token>.webp"). Safe to import from client components. */
export function avatarUrl(avatarKey: string | null | undefined): string | null {
  return avatarKey ? `/media/${avatarKey}` : null;
}

export const AVATAR_KEY_PATTERN = /^[A-Za-z0-9_-]{20,80}\.webp$/;
