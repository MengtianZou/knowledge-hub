import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  Body,
  BadRequestException
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentService } from './document.service';
import { PermissionCode } from '../common/constants/permissions';
import { RequirePermission } from '../auth/decorators/require-permission.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthUser } from '../auth/auth-user.interface';
import { UploadParseDto } from './dto/upload-parse.dto';

@Controller('document')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) { }

  @Post('upload/parse')
  @RequirePermission(PermissionCode.documentCreate)
  // 文件的类型， 大小上限
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 200 * 1024 * 1024
      }
    })
  )
  uploadAndParse(
    @UploadedFile() file: Express.Multer.File,
    @Body() meta: UploadParseDto,
    @CurrentUser() user: AuthUser
  ) {
    if (!file) {
      throw new BadRequestException('请上传文件 (form-data 字段名： file)')
    }

    return this.documentService.uploadAndCreateDocument(file, meta, user)
  }
}
