import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { ImageSource } from "@core/ports/image-source";

const client = new S3Client({});

export class S3ImageSource implements ImageSource {
  async getStream(bucket: string, key: string): Promise<Buffer> {
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    const response = await client.send(command);
    return Buffer.from(await response.Body!.transformToByteArray());
  }
}
