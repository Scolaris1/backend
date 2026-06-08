import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { MailModule } from './mail/mail.module';
import { UsersModule } from './users/users.module';
import { AnneeScolaireModule } from './annee-scolaire/annee-scolaire.module';
import { NiveauxModule } from './niveaux/niveaux.module';
import { ClassesModule } from './classes/classes.module';
import { MatieresModule } from './matieres/matieres.module';
import { EnseignantsModule } from './enseignants/enseignants.module';
import { ParentsModule } from './parents/parents.module';
import { ElevesModule } from './eleves/eleves.module';
import { NotesModule } from './notes/notes.module';

@Module({
  imports: [
    PrismaModule,
    MailModule,
    AuthModule,
    UsersModule,
    AnneeScolaireModule,
    NiveauxModule,
    ClassesModule,
    MatieresModule,
    EnseignantsModule,
    ParentsModule,
    ElevesModule,
    NotesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
