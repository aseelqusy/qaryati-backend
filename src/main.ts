
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { getCorsConfig } from './modules/security/cors.config';
import helmet from 'helmet';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());

  // Global DTO validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors(getCorsConfig());

  // Swagger API documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Qaryati API')
    .setDescription(
  'Qaryati - Palestinian Villages Knowledge Platform. ' +
    'All business API endpoints are versioned under /api/v1. ' +
    'Health and infrastructure endpoints remain unversioned.',
)
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  SwaggerModule.setup(
    'api/docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(3000);
}

void bootstrap();
