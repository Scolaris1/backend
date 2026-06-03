import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { join } from 'path';
import { buildSwaggerConfig } from './swagger.config';

export function setupSwagger(app: INestApplication): void {
  const expressApp = app as NestExpressApplication;
  const swaggerAssetsPath = join(__dirname, '..', 'swagger');

  expressApp.useStaticAssets(swaggerAssetsPath, {
    prefix: '/swagger-assets',
  });

  const config = buildSwaggerConfig();
  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
      docExpansion: 'list',
      defaultModelsExpandDepth: 2,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
    },
    customSiteTitle: 'School Manager — API',
    customCssUrl: '/swagger-assets/swagger-ui.css',
    customJs: '/swagger-assets/swagger-auth.plugin.js',
  });
}
