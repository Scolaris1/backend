import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  Genre,
  PrismaClient,
  Role,
  StatutPaiement,
} from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function hashPassword(plain: string) {
  const bcrypt = await import('bcryptjs');
  return bcrypt.hash(plain, 10);
}

async function main() {
  const adminPassword = await hashPassword('Admin1234!');
  const enseignantPassword = await hashPassword('Enseignant1234!');
  const parentPassword = await hashPassword('Parent1234!');

  await prisma.user.upsert({
    where: { email: 'admin@school.com' },
    update: {
      password: adminPassword,
      role: Role.ADMIN,
      isActive: true,
      isVerified: true,
    },
    create: {
      email: 'admin@school.com',
      password: adminPassword,
      role: Role.ADMIN,
      isActive: true,
      isVerified: true,
    },
  });

  const annee = await prisma.anneeScolaire.upsert({
    where: { id: 'seed-annee-2024' },
    update: {
      libelle: '2024-2025',
      dateDebut: new Date('2024-09-01'),
      dateFin: new Date('2025-07-15'),
      estActive: true,
    },
    create: {
      id: 'seed-annee-2024',
      libelle: '2024-2025',
      dateDebut: new Date('2024-09-01'),
      dateFin: new Date('2025-07-15'),
      estActive: true,
    },
  });

  await prisma.anneeScolaire.updateMany({
    where: { id: { not: annee.id } },
    data: { estActive: false },
  });

  const niveauxData = [
    { id: 'seed-niv-6', nom: '6ème', ordre: 1 },
    { id: 'seed-niv-5', nom: '5ème', ordre: 2 },
    { id: 'seed-niv-4', nom: '4ème', ordre: 3 },
    { id: 'seed-niv-3', nom: '3ème', ordre: 4 },
  ];

  for (const n of niveauxData) {
    await prisma.niveau.upsert({
      where: { id: n.id },
      update: { nom: n.nom, ordre: n.ordre },
      create: n,
    });
  }

  const classesData = [
    {
      id: 'seed-cl-6a',
      nom: '6ème A',
      niveauId: 'seed-niv-6',
      capaciteMax: 35,
    },
    {
      id: 'seed-cl-6b',
      nom: '6ème B',
      niveauId: 'seed-niv-6',
      capaciteMax: 35,
    },
    {
      id: 'seed-cl-5a',
      nom: '5ème A',
      niveauId: 'seed-niv-5',
      capaciteMax: 32,
    },
  ];

  for (const c of classesData) {
    await prisma.classe.upsert({
      where: { id: c.id },
      update: {
        nom: c.nom,
        niveauId: c.niveauId,
        anneeScolaireId: annee.id,
        capaciteMax: c.capaciteMax,
      },
      create: {
        ...c,
        anneeScolaireId: annee.id,
      },
    });
  }

  const matieresData = [
    {
      id: 'seed-mat-math',
      nom: 'Mathématiques',
      code: 'MATH',
      couleur: '#2563eb',
    },
    { id: 'seed-mat-fr', nom: 'Français', code: 'FRAN', couleur: '#dc2626' },
    { id: 'seed-mat-ang', nom: 'Anglais', code: 'ANGL', couleur: '#7c3aed' },
  ];

  for (const m of matieresData) {
    await prisma.matiere.upsert({
      where: { id: m.id },
      update: { nom: m.nom, code: m.code, couleur: m.couleur },
      create: m,
    });
  }

  const enseignantUser = await prisma.user.upsert({
    where: { email: 'enseignant@school.com' },
    update: {
      password: enseignantPassword,
      role: Role.ENSEIGNANT,
      isActive: true,
      isVerified: true,
    },
    create: {
      email: 'enseignant@school.com',
      password: enseignantPassword,
      role: Role.ENSEIGNANT,
      isActive: true,
      isVerified: true,
    },
  });

  const enseignant = await prisma.enseignant.upsert({
    where: { userId: enseignantUser.id },
    update: {
      nom: 'Rakoto',
      prenom: 'Jean',
      telephone: '+261 34 00 000 01',
      genre: Genre.MASCULIN,
    },
    create: {
      userId: enseignantUser.id,
      nom: 'Rakoto',
      prenom: 'Jean',
      telephone: '+261 34 00 000 01',
      genre: Genre.MASCULIN,
    },
  });

  const parentUser = await prisma.user.upsert({
    where: { email: 'parent@school.com' },
    update: {
      password: parentPassword,
      role: Role.PARENT,
      isActive: true,
      isVerified: true,
    },
    create: {
      email: 'parent@school.com',
      password: parentPassword,
      role: Role.PARENT,
      isActive: true,
      isVerified: true,
    },
  });

  const parent = await prisma.parent.upsert({
    where: { userId: parentUser.id },
    update: {
      nom: 'Rasoa',
      prenom: 'Marie',
      telephone: '+261 33 00 000 02',
      genre: Genre.FEMININ,
      profession: 'Commerçante',
    },
    create: {
      userId: parentUser.id,
      nom: 'Rasoa',
      prenom: 'Marie',
      telephone: '+261 33 00 000 02',
      genre: Genre.FEMININ,
      profession: 'Commerçante',
    },
  });

  const elevesData = [
    {
      id: 'seed-elv-1',
      matricule: 'ELV-2024-0001',
      nom: 'Rakoto',
      prenom: 'Paul',
      genre: Genre.MASCULIN,
      classeId: 'seed-cl-6a',
      dateNaissance: new Date('2012-03-15'),
    },
    {
      id: 'seed-elv-2',
      matricule: 'ELV-2024-0002',
      nom: 'Rabe',
      prenom: 'Sofia',
      genre: Genre.FEMININ,
      classeId: 'seed-cl-6a',
      dateNaissance: new Date('2012-07-22'),
    },
    {
      id: 'seed-elv-3',
      matricule: 'ELV-2024-0003',
      nom: 'Andria',
      prenom: 'Tiana',
      genre: Genre.FEMININ,
      classeId: 'seed-cl-6b',
      dateNaissance: new Date('2011-11-08'),
    },
    {
      id: 'seed-elv-4',
      matricule: 'ELV-2024-0004',
      nom: 'Razafy',
      prenom: 'Hery',
      genre: Genre.MASCULIN,
      classeId: 'seed-cl-5a',
      dateNaissance: new Date('2010-05-30'),
    },
    {
      id: 'seed-elv-5',
      matricule: 'ELV-2024-0005',
      nom: 'Rasoa',
      prenom: 'Lina',
      genre: Genre.FEMININ,
      classeId: 'seed-cl-6a',
      dateNaissance: new Date('2012-01-12'),
    },
  ];

  for (const e of elevesData) {
    await prisma.eleve.upsert({
      where: { id: e.id },
      update: {
        matricule: e.matricule,
        nom: e.nom,
        prenom: e.prenom,
        genre: e.genre,
        classeId: e.classeId,
        dateNaissance: e.dateNaissance,
      },
      create: e,
    });
  }

  await prisma.eleveParent.upsert({
    where: {
      eleveId_parentId: { eleveId: 'seed-elv-5', parentId: parent.id },
    },
    update: { lienParente: 'mère', estTuteurLegal: true },
    create: {
      eleveId: 'seed-elv-5',
      parentId: parent.id,
      lienParente: 'mère',
      estTuteurLegal: true,
    },
  });

  await prisma.eleveParent.upsert({
    where: {
      eleveId_parentId: { eleveId: 'seed-elv-1', parentId: parent.id },
    },
    update: { lienParente: 'tuteur', estTuteurLegal: false },
    create: {
      eleveId: 'seed-elv-1',
      parentId: parent.id,
      lienParente: 'tuteur',
      estTuteurLegal: false,
    },
  });

  const affectations = [
    { id: 'seed-mc-1', matiereId: 'seed-mat-math', classeId: 'seed-cl-6a' },
    { id: 'seed-mc-2', matiereId: 'seed-mat-fr', classeId: 'seed-cl-6a' },
    { id: 'seed-mc-3', matiereId: 'seed-mat-ang', classeId: 'seed-cl-6b' },
  ];

  for (const a of affectations) {
    await prisma.matiereClasse.upsert({
      where: { id: a.id },
      update: {
        matiereId: a.matiereId,
        classeId: a.classeId,
        enseignantId: enseignant.id,
        coefficient: 2,
      },
      create: {
        ...a,
        enseignantId: enseignant.id,
        coefficient: 2,
      },
    });
  }

  const periode = await prisma.periode.upsert({
    where: { id: 'seed-per-t1' },
    update: {
      nom: 'Trimestre 1',
      dateDebut: new Date('2024-09-01'),
      dateFin: new Date('2024-12-20'),
      anneeScolaireId: annee.id,
    },
    create: {
      id: 'seed-per-t1',
      nom: 'Trimestre 1',
      dateDebut: new Date('2024-09-01'),
      dateFin: new Date('2024-12-20'),
      anneeScolaireId: annee.id,
    },
  });

  const notesData = [
    { eleveId: 'seed-elv-5', valeur: 15, appreciation: 'Très bon travail' },
    { eleveId: 'seed-elv-5', valeur: 12, appreciation: 'Peut mieux faire' },
    { eleveId: 'seed-elv-1', valeur: 14, appreciation: 'Bon niveau' },
  ];

  for (let i = 0; i < notesData.length; i++) {
    const n = notesData[i];
    await prisma.note.upsert({
      where: { id: `seed-note-${i + 1}` },
      update: {
        valeur: n.valeur,
        appreciation: n.appreciation,
        eleveId: n.eleveId,
        matiereClasseId: 'seed-mc-1',
        periodeId: periode.id,
        enseignantId: enseignant.id,
      },
      create: {
        id: `seed-note-${i + 1}`,
        valeur: n.valeur,
        appreciation: n.appreciation,
        eleveId: n.eleveId,
        matiereClasseId: 'seed-mc-1',
        periodeId: periode.id,
        enseignantId: enseignant.id,
      },
    });
  }

  await prisma.paiement.upsert({
    where: { id: 'seed-pay-1' },
    update: {
      montant: 150000,
      montantPaye: 150000,
      statut: StatutPaiement.PAYE,
      description: 'Frais de scolarité T1',
      dateEcheance: new Date('2024-10-01'),
      datePaiement: new Date('2024-09-28'),
      eleveId: 'seed-elv-5',
    },
    create: {
      id: 'seed-pay-1',
      montant: 150000,
      montantPaye: 150000,
      statut: StatutPaiement.PAYE,
      description: 'Frais de scolarité T1',
      dateEcheance: new Date('2024-10-01'),
      datePaiement: new Date('2024-09-28'),
      eleveId: 'seed-elv-5',
    },
  });

  console.log('Seed terminé :');
  console.log('  Admin       : admin@school.com / Admin1234!');
  console.log('  Enseignant  : enseignant@school.com / Enseignant1234!');
  console.log('  Parent      : parent@school.com / Parent1234!');
  console.log(
    `  Données     : ${elevesData.length} élèves, ${classesData.length} classes, ${matieresData.length} matières`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
