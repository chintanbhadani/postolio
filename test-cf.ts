import { CloudflareStorage } from './libraries/nestjs-libraries/src/upload/cloudflare.storage';
import * as dotenv from 'dotenv';
dotenv.config();

const storage = new CloudflareStorage(
  process.env.CLOUDFLARE_ACCOUNT_ID!,
  process.env.CLOUDFLARE_ACCESS_KEY!,
  process.env.CLOUDFLARE_SECRET_ACCESS_KEY!,
  process.env.CLOUDFLARE_REGION!,
  process.env.CLOUDFLARE_BUCKETNAME!,
  process.env.CLOUDFLARE_BUCKET_URL!
);

async function run() {
  try {
    const url = await storage.uploadSimple('https://raw.githubusercontent.com/github/explore/80688e429a7d4ef2fca1e82350fe8e3517d3494d/collections/github-pages-examples/github-pages-examples.png');
    console.log('Success:', url);
  } catch (err) {
    console.error('Error:', err);
  }
}

run();
