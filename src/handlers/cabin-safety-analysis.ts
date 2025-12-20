import { S3Handler } from "aws-lambda";
import {
  RekognitionClient,
  DetectLabelsCommand,
  DetectCustomLabelsCommand,
} from "@aws-sdk/client-rekognition";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";

const rekognition = new RekognitionClient({});
const s3 = new S3Client({});
const dynamodb = new DynamoDBClient({});

const CUSTOM_MODEL_ARN =
  "arn:aws:rekognition:us-east-1:123456789012:project/cabin-safety-model/version/1"; // Your trained model
const CABIN_RESULTS_TABLE = "CabinSafetyResults";

export const handler: S3Handler = async (event) => {
  const record = event.Records[0].s3;
  const bucket = record.bucket.name;
  const key = record.object.key;

  // Extract vehicleId from key: e.g., veh-123/cabin/2025-12-19/image.jpg
  const vehicleId = key.split("/")[0];

  // Download image
  const getObject = await s3.send(
    new GetObjectCommand({ Bucket: bucket, Key: key })
  );
  const imageBytes = await getObject.Body?.transformToByteArray();

  if (!imageBytes) return;

  const image = { Bytes: Buffer.from(imageBytes) };

  try {
    // 1. Pre-trained labels: Detect people, seatbelts
    const detectLabels = await rekognition.send(
      new DetectLabelsCommand({
        Image: image,
        MaxLabels: 20,
        MinConfidence: 70,
      })
    );

    // 2. Custom Labels: Your trained model for "seatbelt_fastened", "open_container", etc.
    const customLabels = await rekognition.send(
      new DetectCustomLabelsCommand({
        Image: image,
        ProjectVersionArn: CUSTOM_MODEL_ARN,
        MinConfidence: 80,
      })
    );

    const peopleCount =
      detectLabels.Labels?.filter((l) => l.Name === "Person").reduce(
        (sum, l) => sum + (l.Instances?.length || 0),
        0
      ) || 0;

    const hasSeatbelt = !!customLabels.CustomLabels?.some(
      (l) => l.Name === "seatbelt_fastened" && l.Confidence! > 80
    );

    const prohibitedItems =
      customLabels.CustomLabels?.filter((l) =>
        ["open_container", "weapon"].includes(l.Name!)
      ) || [];

    const isSafe =
      peopleCount > 0 && hasSeatbelt && prohibitedItems.length === 0;

    // Save results
    await dynamodb.send(
      new PutItemCommand({
        TableName: CABIN_RESULTS_TABLE,
        Item: {
          vehicleId: { S: vehicleId },
          imageKey: { S: key },
          timestamp: { S: new Date().toISOString() },
          occupantCount: { N: peopleCount.toString() },
          seatbeltStatus: { BOOL: hasSeatbelt },
          prohibitedItems: { L: prohibitedItems.map((i) => ({ S: i.Name! })) },
          isSafe: { BOOL: isSafe },
        },
      })
    );

    // If unsafe → Trigger alert (e.g., IoT command to start Chime live stream)
    if (!isSafe) {
      // Publish to IoT topic for dashboard/operator alert
      // Or invoke Chime meeting creation
    }
  } catch (err) {
    console.error("Cabin analysis failed:", err);
  }
};
