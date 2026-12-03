import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
// 全局守卫 拦截所有的请求  authorization
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtStrategy } from './jwt.strategy';
import { PermissionGuard } from './permission.guard';
import { RolesGuard } from './roles.guard';
import { EmailActivationService } from './email-activation.service';
import { EmailService } from './emai.service';

@Module({
  imports: [UserModule, JwtModule.registerAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({
      secret: config.get<string>('JWT_SECRET', 'dev-secret-change-me'),
      signOptions: { expiresIn: '1h' },
    }),
  })],
  controllers: [AuthController],
  providers: [
    AuthService,
    EmailActivationService,
    EmailService,
    JwtStrategy,
    // 全局守卫
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionGuard,
    }
  ],
})
export class AuthModule { }
