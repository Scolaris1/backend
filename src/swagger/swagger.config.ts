import { DocumentBuilder } from '@nestjs/swagger';

export function buildSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle('School Manager API')
    .setDescription(
      `
## Système de gestion scolaire

API REST pour la gestion des élèves, notes, absences, emplois du temps et finances.

---

### Tester la connexion (Swagger UI)

| Étape | Action |
|------|--------|
| 1 | Ouvrir **POST /api/auth/login** → cliquer sur **Try it out** |
| 2 | Sélectionner l'exemple **Administrateur (démo)** |
| 3 | Cliquer sur **Execute** — le **token JWT** est enregistré automatiquement |
| 4 | Vérifier avec **GET /api/auth/profile** |

> Compte démo (après \`npx prisma db seed\`) : \`admin@school.com\` / \`Admin1234!\`

---

### Authentification manuelle

1. Cliquer sur **Authorize** (cadenas en haut à droite)
2. Coller uniquement le token (sans le préfixe \`Bearer\`)
3. Les routes protégées utiliseront ce jeton

---

### Rôles

| Rôle | Accès |
|------|--------|
| \`ADMIN\` | Accès complet |
| \`DIRECTION\` | Pilotage pédagogique |
| \`SECRETAIRE\` | Administration et finances |
| \`ENSEIGNANT\` | Notes et absences |
| \`SURVEILLANT\` | Vie scolaire |
| \`PARENT\` | Portail parent |
| \`ELEVE\` | Espace élève |
      `.trim(),
    )
    .setVersion('1.0.0')
    .addServer('http://localhost:3001', 'Développement local')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description:
          'Token obtenu via POST /api/auth/login — colle uniquement la valeur du token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('Auth', 'Connexion, profil et gestion des comptes')
    .build();
}
