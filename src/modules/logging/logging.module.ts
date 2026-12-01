
import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',

        genReqId: (req, res) => {
          const incomingId = req.headers['x-request-id'];

          const requestId =
            typeof incomingId === 'string' &&
            UUID_REGEX.test(incomingId)
              ? incomingId
              : randomUUID();

          res.setHeader('x-request-id', requestId);

          return requestId;
        },

        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'req.body.password',
            'req.body.refreshToken',
            'res.headers["set-cookie"]',
          ],
          censor: '[REDACTED]',
        },

        autoLogging: true,
      },
    }),
  ],
  exports: [LoggerModule],
})
export class LoggingModule {}
