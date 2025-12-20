import { S3Handler } from "aws-lambda";
import { AnalyzeAndStoreUseCase } from "@core/use-cases/analyze-and-store";
import { S3ImageSource } from "@infra/adapters/s3-image-source";
import { RekognitionAnalyzer } from "@infra/adapters/rekognition-analyzer";
import { DynamoDBRepository } from "@infra/adapters/dynamodb-repository";
import { IoTStreamingCommander } from "@infra/adapters/iot-streaming-commander";

const useCase = new AnalyzeAndStoreUseCase(
  new S3ImageSource(),
  new RekognitionAnalyzer(),
  new DynamoDBRepository(),
  new IoTStreamingCommander() // Optional – omit if no real-time needed
);

export const handler: S3Handler = async (event) => {
  const record = event.Records[0].s3;
  const bucket = record.bucket.name;
  const key = record.object.key;
  const vehicleId = key.split("/")[0]; // e.g., vehicle-123/image.jpg

  await useCase.execute(bucket, key, vehicleId);
};
