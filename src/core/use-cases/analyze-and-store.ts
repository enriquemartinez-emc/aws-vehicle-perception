import { ImageSource } from "@ports/image-source";
import { ImageAnalyzer } from "@ports/image-analyzer";
import { PerceptionRepository } from "@ports/perception-repository";
import { StreamingCommander } from "@ports/streaming-commander";
import { PerceptionResult } from "@core/domain/PerceptionResult";
import { Label } from "@core/domain/Label";

export class AnalyzeAndStoreUseCase {
  constructor(
    private imageSource: ImageSource,
    private analyzer: ImageAnalyzer,
    private perceptionRepository: PerceptionRepository,
    private commander?: StreamingCommander
  ) {}

  async execute(bucket: string, key: string, vehicleId: string): Promise<void> {
    const imageBuffer = await this.imageSource.getStream(bucket, key);
    const labels = await this.analyzer.analyze(imageBuffer);

    const result: PerceptionResult = {
      imageKey: key,
      timestamp: new Date(),
      vehicleId,
      labels,
    };

    await this.perceptionRepository.save(result);

    // Real-time trigger: High-risk detection → Start live stream via IoT
    if (
      labels.some((l: Label) => l.name === "Pedestrian" && l.confidence > 90)
    ) {
      await this.commander?.commandStartStreaming(vehicleId);
    }
  }
}
