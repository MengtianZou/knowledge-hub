import {
  Injectable
} from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  constructor(
    private readonly mailer: MailerService,
    private readonly config: ConfigService
  ) { }
  async sendActivationEmail(
    email: string,
    username: string,
    token: string
  ): Promise<void> {
    const baseUrl = this.config.get<string>(
      'APP_PUBLIC_URL',
      'http://localhost:3000'
    );
    const link = `${baseUrl}/auth/verify-email?token=${token}`;
    await this.mailer.sendMail({
      to: email,
      subject: '激活您的知识库账户',
      text: `您好 ${username}, 请点击以下链接激活账户 (5分钟内有效)： \n ${link}`,
      html: `
      <p>您好 <strong>${username}</strong>,</p>
      <p>欢迎注册知识库，请点击下方链接激活账户(5分钟内有效)</p>
      <p><a href="${link}">${link}</a></p>
      <p>如非本人操作，请忽略此邮件。</p>
      `
    })
  }
}