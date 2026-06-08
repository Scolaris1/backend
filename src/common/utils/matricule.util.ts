import { PrismaService } from '../../prisma/prisma.service';

export async function generateMatricule(prisma: PrismaService): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `ELV-${year}-`;

  const last = await prisma.eleve.findFirst({
    where: { matricule: { startsWith: prefix } },
    orderBy: { matricule: 'desc' },
    select: { matricule: true },
  });

  let next = 1;
  if (last?.matricule) {
    const seq = parseInt(last.matricule.replace(prefix, ''), 10);
    if (!Number.isNaN(seq)) next = seq + 1;
  }

  return `${prefix}${String(next).padStart(4, '0')}`;
}
