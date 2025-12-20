import { Label } from "@domain/types";

export interface ImageAnalyzer {
  analyze(imageStream: Buffer): Promise<Label[]>;
}
