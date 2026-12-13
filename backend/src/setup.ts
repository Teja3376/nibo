import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Shared by the server and the tests, so both validate the same way. */
export function setup(app: INestApplication) {
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  // only the local web preview needs CORS; the phone app is not a browser origin
  app.enableCors({ origin: /^http:\/\/localhost:\d+$/ });
  app.enableShutdownHooks();
}
