import { Label } from "@core/domain/Label";

export interface ImageAnalyzer {
  analyze(imageStream: Buffer): Promise<Label[]>;
}
