import {
  Injectable,
  Logger,
  BadRequestException
} from '@nestjs/common';
import { UploadParseDto } from './dto/upload-parse.dto';
import type { AuthUser } from '../auth/auth-user.interface';
import { FileParserService } from './parser/file-parser.service';
import { decodeUploadFilename } from './parser/utils/markdown.util';

@Injectable()
export class DocumentService {
  private readonly logger = new Logger(DocumentService.name)
  constructor(private readonly fileParserService: FileParserService) {

  }
  async uploadAndCreateDocument(
    file: Express.Multer.File,
    meta: UploadParseDto = {},
    user: AuthUser
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('文件不能为空');
    }

    const originalFilename = decodeUploadFilename(file.originalname);
    console.log(originalFilename, '---------');
  }
}
