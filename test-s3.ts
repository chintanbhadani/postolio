import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const _client = new S3Client({
  endpoint: `https://${process.env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  region: process.env.CLOUDFLARE_REGION || "auto",
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_ACCESS_KEY!,
    secretAccessKey: process.env.CLOUDFLARE_SECRET_ACCESS_KEY!,
  },
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
});

_client.middlewareStack.add(
  (next) =>
    async (args: any): Promise<any> => {
      const request = args.request;
      const headers = request.headers;
      delete headers['x-amz-checksum-crc32'];
      delete headers['x-amz-checksum-crc32c'];
      delete headers['x-amz-checksum-sha1'];
      delete headers['x-amz-checksum-sha256'];
      request.headers = headers;

      Object.entries(request.headers).forEach(
        ([key, value]: [string, any]): void => {
          if (!request.headers) {
            request.headers = {};
          }
          request.headers[key] = value;
        }
      );

      return next(args);
    },
  { step: 'build', name: 'customHeaders' }
);

async function run() {
  try {
    const fetch = (await import('node-fetch')).default || globalThis.fetch;
    const resp = await fetch('https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png');
    const buffer = Buffer.from(await resp.arrayBuffer());
    const command = new PutObjectCommand({
      Bucket: process.env.CLOUDFLARE_BUCKETNAME!,
      Key: 'test-upload.png',
      Body: buffer,
      ContentType: 'image/png',
    });
    await _client.send(command);
    console.log("Success!");
  } catch (err) {
    console.error("Error:", err);
  }
}

require('dotenv').config();
run();
