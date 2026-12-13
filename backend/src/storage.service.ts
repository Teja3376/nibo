import { Global, Injectable, Module } from '@nestjs/common';
import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';

// the private "exports" bucket declared in neon.ts. Never point this at a public_read bucket.
@Injectable()
export class StorageService {
  readonly files = new Files({ adapter: neon({ bucket: 'exports' }) });
}

@Global()
@Module({ providers: [StorageService], exports: [StorageService] })
export class StorageModule {}
