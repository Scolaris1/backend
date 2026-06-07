import { Role } from '../../prisma';

/** Chemin frontend après connexion / activation (redirection par rôle). */
export function getRoleRedirectPath(role: Role): string {
  return `/dashboard?role=${role}`;
}
