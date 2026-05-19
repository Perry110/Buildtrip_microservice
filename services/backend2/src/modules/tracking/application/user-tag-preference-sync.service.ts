import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { RedisService } from '../../../shared/redis/redis.service';

@Injectable()
export class UserTagPreferenceSyncService {
  private readonly logger = new Logger(UserTagPreferenceSyncService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly redisService: RedisService,
  ) {}

  /** Copy Redis `user_profile:{userId}:tags` hash → `users.tag_preferences` jsonb. */
  async syncFromRedis(userId: string): Promise<void> {
    const redis = this.redisService.getClient();
    const key = `user_profile:${userId}:tags`;
    const raw = await redis.hgetall(key);
    if (!raw || Object.keys(raw).length === 0) {
      return;
    }

    const scores: Record<string, number> = {};
    for (const [tag, value] of Object.entries(raw)) {
      const n = parseFloat(value);
      if (!Number.isNaN(n)) {
        scores[tag] = n;
      }
    }

    await this.userRepository.update(
      { id: userId },
      { tagPreferences: scores },
    );
  }

  async getTagScoresForUser(userId: string): Promise<Record<string, number>> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true, tagPreferences: true },
    });
    const prefs = user?.tagPreferences ?? {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(prefs)) {
      const n = typeof v === 'number' ? v : parseFloat(String(v));
      if (!Number.isNaN(n)) {
        out[k] = n;
      }
    }
    if (Object.keys(out).length > 0) {
      return out;
    }

    const redis = this.redisService.getClient();
    const raw = await redis.hgetall(`user_profile:${userId}:tags`);
    for (const [tag, value] of Object.entries(raw ?? {})) {
      const n = parseFloat(value);
      if (!Number.isNaN(n)) {
        out[tag] = n;
      }
    }
    return out;
  }
}
