import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { AppModule } from './app.module.js';
import { setup } from './setup.js';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const app = await NestFactory.create(AppModule);
setup(app);
await app.listen(process.env.PORT ?? 4000);
