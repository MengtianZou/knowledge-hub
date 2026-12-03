import {
  Injectable
} from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
// 生成随机字符串
import { randomBytes } from 'crypto';

export const ACTIVATION_TOKEN_TTL_SECONDS = 86400;
const TOKEN_PREFIX = 'email:activation:token:';
const USER_PREFIX = 'email:activation:user:';

@Injectable()
export class EmailActivationService {
  constructor(private readonly redis: RedisService) {
  }
  private tokenKey(token: string): string {
    return `${TOKEN_PREFIX}${token}`
  }
  private userKey(userId: string): string {
    return `${USER_PREFIX}${userId}`;
  }
  async createToken(userId: string): Promise<string> {
    // 先删除旧的激活令牌
    const existing = await this.redis.get(this.userKey(userId));
    if (existing) {
      await this.redis.del(this.tokenKey(existing));
    }

    // 生成32 字节的随机二进制数据， 转成十六进制字符串， 作为激活令牌
    const token = randomBytes(32).toString('hex');
    // token -> userId 用户激活链接时， 用token 查出要激活的账号
    console.log(token, '-------token------');
    await this.redis.set(
      this.tokenKey(token),
      userId,
      ACTIVATION_TOKEN_TTL_SECONDS
    )
    await this.redis.set(
      this.userKey(userId),
      token,
      ACTIVATION_TOKEN_TTL_SECONDS
    )
    return token;
  }
  async consumeToken(token: string): Promise<string | null> {
    const userId = await this.redis.get(this.tokenKey(token));
    if (!userId) {
      return null;
    }
    await this.redis.del(this.tokenKey(token));
    await this.redis.del(this.userKey(userId));
    return userId;
  }
}
