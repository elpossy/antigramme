export interface PublicUser {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
}

export function displayName(user: PublicUser): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ') || `@${user.username}`;
}
