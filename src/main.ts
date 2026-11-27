import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // This line turns on the DTO validation globally
  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  
  await app.listen(3000);
}
bootstrap();
