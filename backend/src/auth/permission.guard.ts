// 权限守卫
import {
  // 守卫接口
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable
} from '@nestjs/common';
// 反射器, metadata
import { Reflector } from '@nestjs/core';
import type { AuthUser } from './auth-user.interface';
import { RoleCode } from '../common/constants/roles';
// 获得 @RequirePermission('system:user') 中的 system:user
import { PERMISSION_KEY } from './decorators/require-permission.decorator';

@Injectable()
// 必须实现 canActivate 接口
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) { }
  canActivate(context: ExecutionContext): boolean {
    console.log(PERMISSION_KEY);
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSION_KEY,
      [
        context.getHandler(), // 路由处理函数
        context.getClass(), // 路由类
      ]
    )
    console.log(required, '-------');
    if (!required?.length) {
      return true;
    }
    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException('权限不足');
    }
    // 管理员 直接放行
    if (user.roles.includes(RoleCode.ADMIN)) {
      return true;
    }

    const owned = new Set(user.permissions ?? []);
    // 检查用户是否有 required 中的任意一个权限
    const ok = required.some(p => owned.has(p));
    if (!ok) {
      throw new ForbiddenException('权限不足');
    }
    return false;
  }
}