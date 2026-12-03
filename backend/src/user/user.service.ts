import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  ConflictException
} from '@nestjs/common';
import { UserEntity } from './entities/user.entity';
import { Repository } from 'typeorm';
// 注入 Repository 实例
import { InjectRepository } from '@nestjs/typeorm';
import { compare, hash } from 'bcryptjs';
import { RoleEntity } from './entities/role.entity';
import { UserRoleEntity } from './entities/user-role.entity';
import { PermissionService } from './permission.service';
import { AuthUser } from '../auth/auth-user.interface';
import { TeamService } from '../team/team.service';
import { nextSnowFlakeId } from '../common/snowflake-id';
import { RoleCode } from '../common/constants/roles';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    @InjectRepository(RoleEntity)
    private readonly roleRepo: Repository<RoleEntity>,
    @InjectRepository(UserRoleEntity)
    private readonly userRoleRepo: Repository<UserRoleEntity>,
    private readonly permissionService: PermissionService,
    private readonly teamService: TeamService,
  ) {

  }
  async validateCredentials(username: string, password: string) {
    // 登录验证流程 
    const user = await this.findByUsername(username);
    console.log(user, '????');
    if (!user) {
      throw new UnauthorizedException('用户名或密码错误');
    }
    // 校验用户状态 禁用的报错
    if (user.status !== 1) {
      throw new UnauthorizedException('用户已被禁用');
    }

    if (user.emailVerified === 0) {
      throw new UnauthorizedException('用户未验证邮箱');
    }

    // 比对下密码
    const ok = await compare(password, user.password);
    if (!ok) {
      throw new UnauthorizedException('用户名或密码错误');
    }
    console.log(typeof user.id, user.id, '//////////////');
    // 获得用户角色编码
    const roles = await this.getRoleCodes(user.id);
    console.log(roles, '???????');
    // 获得用户权限
    // 权限守卫？ 
    const permissions = await this.permissionService.getUserPermissionCodes(user.id);
    console.log(permissions);

    return this.toAuthUser(user, roles, permissions);
  }

  async touchLastLogin(userId: string): Promise<void> {
    await this.userRepo.update(userId, {
      lastLoginAt: new Date(),
    })
  }

  async toAuthUser(
    user: UserEntity,
    roles: string[],
    permissions: string[]
  ): Promise<AuthUser> {
    const teamIds = await this.teamService.listAccessableTeamIds(user.id);
    console.log(teamIds, '???????');

    return {
      userId: user.id,
      username: user.username,
      realName: user.realName,
      email: user.email,
      avatar: user.avatar,
      roles,
      permissions,
      teamIds
    }
  }

  // ts 函数返回值约束  数据库操作 promise 一条用户记录  
  async findByUsername(username: string): Promise<UserEntity | null> {
    return this.userRepo.findOne({
      where: { username, deleted: false }
    })
  }
  // 获得用户角色编码
  async getRoleCodes(userId: string): Promise<string[]> {
    const rows = await this.userRoleRepo
      // 复杂查询， 手动拼SQL ？
      // ur 是user-role 表的 别名 简称
      .createQueryBuilder('ur')
      // 内连
      .innerJoin(RoleEntity, 'r', 'r.id = ur.role_id')
      // :userId 占位符
      .where('ur.user_id = :userId', { userId })
      .andWhere('r.status = 1')
      .select('r.role_code', 'roleCode')
      .getRawMany<{ roleCode: string }>()

    return rows.map((r) => r.roleCode)
  }

  async buildAuthUser(userId: string): Promise<AuthUser> {
    const user = await this.findByIdOrThrow(userId);
    if (user.status !== 1) {
      throw new UnauthorizedException('账户已禁用')
    }
    const roles = await this.getRoleCodes(userId);
    const permissions = await this.permissionService.getUserPermissionCodes(userId);
    return this.toAuthUser(user, roles, permissions);
  }

  async findByIdOrThrow(userId: string): Promise<UserEntity> {
    const user = await this.userRepo.findOne({
      where: { id: userId, deleted: false }
    });

    if (!user) {
      throw new NotFoundException("用户不存在");
    }

    return user;
  }

  async deleteUser(userId: string): Promise<void> {
    const user = await this.findByIdOrThrow(userId);
    user.deleted = true;
    await this.userRepo.save(user);
  }
  async register(input: {
    username: string;
    password: string;
    email?: string;
    realName?: string;
    requireEmailVerification?: boolean;
  }): Promise<{ userId: string; emailVerificationRequired?: boolean }> {
    const exists = await this.findByUsername(input.username);
    if (exists) {
      throw new ConflictException('用户名已存在');
    }
    if (input.email) {
      const emailUsed = await this.findByEmail(input.email);
      if (emailUsed) {
        throw new ConflictException('邮箱已存在');
      }
    }
    // 生成用户雪花ID
    const userId = nextSnowFlakeId();
    const needVerify = input.requireEmailVerification && !!input.email;
    // 创建用户实体
    const user = this.userRepo.create({
      id: userId,
      username: input.username,
      password: await hash(input.password, 10),
      email: input.email ?? null,
      realName: input.realName ?? null,
      status: needVerify ? 0 : 1,
      emailVerified: needVerify ? 0 : 1
    });
    // 持久化到数据库
    await this.userRepo.save(user);
    await this.assignRole(userId, RoleCode.USER);

    return {
      userId,
      emailVerificationRequired: needVerify
    }
  }

  async assignRole(userId: string, roleCode: string): Promise<void> {
    const role = await this.roleRepo.findOne({ where: { roleCode } });
    if (!role) {
      throw new NotFoundException(`角色 ${roleCode} 不存在`)
    }
    const exists = await this.userRoleRepo.findOne({
      where: { userId, roleId: role.id }
    });

    if (exists) return;

    await this.userRoleRepo.save(
      this.userRoleRepo.create({
        id: nextSnowFlakeId(),
        userId,
        roleId: role.id
      })
    );

  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.userRepo.findOne({ where: { email, deleted: false } })
  }

  async activateEmail(userId: string): Promise<string> {
    const user = await this.findByIdOrThrow(userId);
    if (user.emailVerified === 1) return '账户已激活，请直接登录'
    user.emailVerified = 1;
    user.status = 1;
    await this.userRepo.save(user);
    return '账户激活成功，请登录'
  }
}
