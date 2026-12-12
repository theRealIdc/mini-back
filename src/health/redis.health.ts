import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Redis } from 'ioredis';

@Injectable()
export class RedisHealthIndicator implements OnModuleDestroy {
  private redis = new Redis(process.env.REDIS_URL!, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null, // pas de reconnexion en boucle
  });

  constructor(private readonly indicator: HealthIndicatorService) {
    this.redis.on('error', () => {}); // évite les "Unhandled error event"
  }

  async isHealthy(key: string) {
    const check = this.indicator.check(key);
    try {
      if (this.redis.status === 'wait' || this.redis.status === 'end') {
        await this.redis.connect();
      }
      await this.redis.ping();
      return check.up();
    } catch (e) {
      return check.down({ message: (e as Error).message });
    }
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }
}
