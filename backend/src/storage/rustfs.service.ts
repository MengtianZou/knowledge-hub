import {
  // 创建桶
  CreateBucketCommand,
  // 检查桶是否存在
  HeadBucketCommand,
  // 上传文件到桶
  PutObjectCommand,
  // 连接对象
  S3Client
} from '@aws-sdk/client-s3';
import {
  //可注入依赖
  Injectable,
  // 日志记录器
  Logger,
  // 模块初始化时调用
  OnModuleInit,
  // **503 Service Unavailable**
  ServiceUnavailableException
} from '@nestjs/common';
import {
  ConfigService
} from '@nestjs/config';
import { randomUUID } from 'crypto';
import { extname } from 'path';

@Injectable()
export class RustfsService implements OnModuleInit {
  // 日志记录器
  private readonly logger = new Logger(RustfsService.name);
  private enabled = false;
  private bucket = '';
  private publicBaseUrl = '';
  private client: S3Client | null = null;

  constructor(private readonly config: ConfigService) {

  }
  onModuleInit() {
    this.enabled = this.config.get<string>('RUSTFS_ENABLED', 'true').toLowerCase() !== 'false';
    if (!this.enabled) {
      this.logger.warn('RustFS 已禁用（RUSTFS_ENABLED=false）,文件上传将跳过');
      return;
    }
    const endpoint = this.config.get<string>(
      'RUSTFS_ENDPOINT',
      'http://localhost:9000'
    );
    const accessKey = this.config.get<string>('RUSTFS_ACCESS_KEY', 'rustfsadmin');
    const secretKey = this.config.get<string>('RUSTFS_SECRET_KEY', 'rustfsadmin');
    const region = this.config.get<string>('RUSTFS_REGION', 'us-east-1');
    this.bucket = this.config.get<string>('RUSTFS_BUCKET', 'knowledge-hub');
    // /a/b/c/
    this.publicBaseUrl = (
      this.config.get<string>('RUSTFS_PUBLIC_URL') || endpoint
    ).replace(/\/$/, '');

    this.client = new S3Client({
      endpoint,
      region,
      credentials: {
        accessKeyId: accessKey,
        secretAccessKey: secretKey,
      },
      forcePathStyle: true
    });
    this.logger.log(`RustFS 已配置： endpoint=${endpoint}, bucket=${this.bucket}, 
      public=${this.publicBaseUrl}`);
    this.ensureBucket().catch((err) => {
      this.logger.warn(
        `RustFS 初始化 bucket 失败 (首次上传时会重试): ${err instanceof Error ? err.message : err}`
      )
    })
  }
  private async ensureBucket(): Promise<void> {
    if (!this.client) return;

    try {
      // 检查bucket是否 存在，权限是否正常， 不返回对象数据
      await this.client.send(
        new HeadBucketCommand({
          Bucket: this.bucket
        })
      )
      return;
    } catch (err) {
    }

    // 创建bucket
    try {
      await this.client.send(new CreateBucketCommand({
        Bucket: this.bucket
      }));
      this.logger.log(`RustFS bucket 已创建：${this.bucket}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
    }
  }
}