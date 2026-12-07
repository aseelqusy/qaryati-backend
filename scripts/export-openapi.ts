import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NestFactory } from '@nestjs/core';

import { AppModule } from '../src/app.module';
import { createSwaggerDocument } from '../src/common/swagger/swagger.config';

const outputPath = join('docs', 'api', 'openapi.json');

async function main(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: false,
  });

  try {
    const document = createSwaggerDocument(app);

    mkdirSync(dirname(outputPath), {
      recursive: true,
    });

    writeFileSync(
      outputPath,
      `${JSON.stringify(document, null, 2)}\n`,
    );

    console.log(`Wrote ${outputPath}`);
  } finally {
    await app.close();
  }
}

void main();