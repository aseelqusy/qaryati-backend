import { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  OpenAPIObject,
  SwaggerModule,
  getSchemaPath,
} from '@nestjs/swagger';
import { ProblemDetailsDto } from '../dto/problem-details.dto';

export function createSwaggerDocument(
  app: INestApplication,
): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Qaryati API')
    .setDescription(
      'Qaryati - Palestinian Villages Knowledge Platform. ' +
        'All business API endpoints are versioned under /api/v1. ' +
        'Health and infrastructure endpoints remain unversioned. ' +
        'Error responses follow RFC 9457 Problem Details.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [ProblemDetailsDto],
  });

  const methods = [
    'get',
    'post',
    'put',
    'patch',
    'delete',
    'options',
    'head',
    'trace',
  ] as const;

  for (const pathItem of Object.values(document.paths)) {
    for (const method of methods) {
      const operation = pathItem[method];

      if (!operation) {
        continue;
      }

      for (const [status, response] of Object.entries(
        operation.responses ?? {},
      )) {
        if (!/^[45]\d{2}$/.test(status)) {
          continue;
        }

        if (
          !response ||
          typeof response !== 'object' ||
          '$ref' in response
        ) {
          continue;
        }

        Object.assign(response, {
          content: {
            'application/problem+json': {
              schema: {
                $ref: getSchemaPath(ProblemDetailsDto),
              },
            },
          },
        });
      }
    }
  }

  return document;
}