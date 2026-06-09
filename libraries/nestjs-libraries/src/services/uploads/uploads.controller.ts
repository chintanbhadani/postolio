import {
  Controller,
  Post,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
  Res,
  NotFoundException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Response } from "express";
import { existsSync, createReadStream } from "fs";
import { UploadsService } from "./uploads.service";

@Controller("uploads")
export class UploadsController {
  constructor(private uploadsService: UploadsService) {}

  @Post()
  @UseInterceptors(FileInterceptor("file"))
  async uploadFile(@UploadedFile() file: any) {
    if (!file) {
      throw new NotFoundException("No file provided");
    }
    return this.uploadsService.uploadFile(file);
  }

  @Get(":year/:month/:day/:filename")
  async getFile(
    @Param("year") year: string,
    @Param("month") month: string,
    @Param("day") day: string,
    @Param("filename") filename: string,
    @Res() res: Response
  ) {
    const filePath = this.uploadsService.getLocalFilePath(year, month, day, filename);
    if (!existsSync(filePath)) {
      throw new NotFoundException("File not found");
    }

    const ext = filename.split(".").pop()?.toLowerCase();
    const mimeMap: Record<string, string> = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      mp4: "video/mp4",
      webm: "video/webm",
    };
    const contentType = (ext && mimeMap[ext]) || "application/octet-stream";
    res.setHeader("Content-Type", contentType);

    const stream = createReadStream(filePath);
    stream.pipe(res);
  }
}
