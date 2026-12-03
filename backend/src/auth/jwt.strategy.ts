import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly authService: AuthService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // 加盐
      secretOrKey: config.get<string>('JWT_SECRET')
    });
  }
  // 校验 jwt 成功后，返回令牌信息
  async validate(payload: any) {
    console.log(payload, '????');
    if (payload.type !== 'access') {
      throw new UnauthorizedException('无效的accessToken');
    }
    return this.authService.buildAuthUser(payload.sub);
  }
}