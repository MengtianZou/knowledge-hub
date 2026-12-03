import {
  Controller,
  Post,
  Body,
  Get,
  Query,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, RefreshTokenDto, RegisterDto } from './dto/auth.dto';
// 自定义装饰器
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AuthUser } from './auth-user.interface';
import { Roles } from './decorators/roles.decorator';
import { RoleCode } from '../common/constants/roles';


@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  // 装饰器 设计模式
  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
  // 刷新令牌
  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Get('verify-email')
  verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  // 请求进来, 触发全局APP_GUARD JWT 守卫
  @Get('/me')
  me(@CurrentUser() user: AuthUser) {
    // console.log(user, 'me');
    return this.authService.getMe(user.userId);
  }

  @Get('reviewer-ids')
  @Roles(RoleCode.ADMIN, RoleCode.REVIEWER)
  getReviewerIds() {
    return this.authService.getReviewerIds();
  }
}
