import { Injectable } from "@nestjs/common";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";

@Injectable()
export class UploadsService {
  private s3Client: S3Client | null = null;
  private isCloudflare = false;

  constructor() {
    const provider = process.env.STORAGE_PROVIDER || "local";
    if (provider === "cloudflare") {
      this.isCloudflare = true;
      const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
      const accessKey = process.env.CLOUDFLARE_ACCESS_KEY;
      const secretKey = process.env.CLOUDFLARE_SECRET_ACCESS_KEY;

      if (accountId && accessKey && secretKey) {
        this.s3Client = new S3Client({
          endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
          region: process.env.CLOUDFLARE_REGION || "auto",
          credentials: {
            accessKeyId: accessKey,
            secretAccessKey: secretKey,
          },
          forcePathStyle: true,
        });
      }
    }
  }

  async uploadFile(file: any): Promise<{ url: string; filename: string }> {
    const randomName = Array(32)
      .fill(null)
      .map(() => Math.round(Math.random() * 16).toString(16))
      .join("");
    
    // Extract extension safely
    const originalName = file.originalname || "file.bin";
    const dotIndex = originalName.lastIndexOf(".");
    const extension = dotIndex !== -1 ? originalName.slice(dotIndex) : "";
    const filename = `${randomName}${extension}`;

    if (this.isCloudflare && this.s3Client) {
      const bucketName = process.env.CLOUDFLARE_BUCKETNAME;
      const bucketUrl = process.env.CLOUDFLARE_BUCKET_URL;
      
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: filename,
        Body: file.buffer,
        ContentType: file.mimetype,
      });

      await this.s3Client.send(command);
      
      // Clean trailing slash and construct URL
      const cleanBucketUrl = bucketUrl?.endsWith("/") ? bucketUrl.slice(0, -1) : bucketUrl;
      return {
        url: `${cleanBucketUrl}/${filename}`,
        filename,
      };
    } else {
      // Local Storage
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");

      const relativePath = join(String(year), month, day);
      const uploadDir = process.env.UPLOAD_DIRECTORY || "./uploads";
      const targetDir = join(uploadDir, relativePath);

      mkdirSync(targetDir, { recursive: true });
      const filePath = join(targetDir, filename);
      writeFileSync(filePath, file.buffer);

      // Return local URL pointing to the GET route we will define
      // FRONTEND_URL is where NEXT_PUBLIC_BACKEND_URL or FRONTEND_URL is defined, let's use BACKEND_URL
      // The frontend uses BACKEND_URL which starts with http://localhost:3005/api
      const backendUrl = process.env.BACKEND_INTERNAL_URL || "http://localhost:3005";
      return {
        url: `${backendUrl}/api/uploads/${year}/${month}/${day}/${filename}`,
        filename,
      };
    }
  }

  getLocalFilePath(year: string, month: string, day: string, filename: string): string {
    const uploadDir = process.env.UPLOAD_DIRECTORY || "./uploads";
    return join(uploadDir, year, month, day, filename);
  }
}
