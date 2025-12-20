export interface ImageSource {
  getStream(bucket: string, key: string): Promise<Buffer>;
}
