import { Role } from '../../prisma';

export const STAFF_ROLES: Role[] = [
  Role.ADMIN,
  Role.DIRECTION,
  Role.SECRETAIRE,
];

export const PERSONNEL_ROLES: Role[] = [
  ...STAFF_ROLES,
  Role.ENSEIGNANT,
  Role.SURVEILLANT,
];
