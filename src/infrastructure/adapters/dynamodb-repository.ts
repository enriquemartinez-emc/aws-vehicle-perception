import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { PerceptionRepository } from "@core/ports/perception-repository";
import { PerceptionResult } from "@core/domain/PerceptionResult";

const client = new DynamoDBClient({});
const TABLE_NAME = process.env.TABLE_NAME || "VehiclePerceptions";

export class DynamoDBRepository implements PerceptionRepository {
  async save(result: PerceptionResult): Promise<void> {
    const item = {
      imageKey: { S: result.imageKey },
      timestamp: { S: result.timestamp.toISOString() },
      vehicleId: { S: result.vehicleId },
      labels: {
        L: result.labels.map((l) => ({
          M: {
            name: { S: l.name },
            confidence: { N: l.confidence.toString() },
          },
        })),
      },
    };

    await client.send(
      new PutItemCommand({ TableName: TABLE_NAME, Item: item })
    );
  }
}
