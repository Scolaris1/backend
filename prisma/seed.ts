import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const bcrypt = await import('bcryptjs');
  const password = await bcrypt.hash('Admin1234!', 10);

  await prisma.user.upsert({
    where: { email: 'admin@school.com' },
    update: {
      password,
      role: Role.ADMIN,
      isActive: true,
      isVerified: true,
    },
    create: {
      email: 'admin@school.com',
      password,
      role: Role.ADMIN,
      isActive: true,
      isVerified: true,
    },
  });

  await prisma.user.updateMany({
    where: { password: { not: null } },
    data: { isActive: true, isVerified: true },
  });

  console.log('Compte admin prêt pour Swagger UI :');
  console.log('  Email    : admin@school.com');
  console.log('  Password : Admin1234!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
