import {
  RekognitionClient,
  DetectLabelsCommand,
} from "@aws-sdk/client-rekognition";
import { ImageAnalyzer } from "@ports/image-analyzer";
import { Label } from "@core/domain/Label";

const client = new RekognitionClient({});

export class RekognitionAnalyzer implements ImageAnalyzer {
  async analyze(imageStream: Buffer): Promise<Label[]> {
    const command = new DetectLabelsCommand({
      Image: { Bytes: imageStream },
      MaxLabels: 50,
      MinConfidence: 70,
    });

    const response = await client.send(command);
    return (
      response.Labels?.map((label) => ({
        name: label.Name!,
        confidence: label.Confidence!,
      })) ?? []
    );
  }
}
