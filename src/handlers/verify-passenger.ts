import { APIGatewayProxyHandler } from "aws-lambda";
import {
  AttributeValue,
  DynamoDBClient,
  PutItemCommand,
  QueryCommand,
} from "@aws-sdk/client-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";

const client = new DynamoDBClient({});
const TABLE_NAME = "RobotaxiRides";

export const handler: APIGatewayProxyHandler = async (event) => {
  const { pin, vehicleId } = JSON.parse(event.body || "{}");

  if (!pin || !vehicleId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "PIN and vehicleId required" }),
    };
  }

  // Find active/pending ride for this vehicle with matching PIN
  const command = new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: "vehicleId-index", // GSI on vehicleId
    KeyConditionExpression: "vehicleId = :vid",
    FilterExpression: "pin = :pin AND #status IN (:pending, :active)",
    ExpressionAttributeValues: {
      ":vid": { S: vehicleId },
      ":pin": { S: pin },
      ":pending": { S: "pending" },
      ":active": { S: "active" },
    },
    ExpressionAttributeNames: { "#status": "status" },
  });

  const response = await client.send(command);

  const rides = response.Items
    ? response.Items.map((item) =>
        unmarshall(item as Record<string, AttributeValue>)
      )
    : [];

  if (rides.length === 0) {
    return { statusCode: 401, body: JSON.stringify({ error: "Invalid PIN" }) };
  }

  // Update ride status to active
  const ride = rides[0];
  await client.send(
    new PutItemCommand({
      TableName: TABLE_NAME,
      Item: {
        ...ride,
        status: { S: "active" },
        startedAt: { S: new Date().toISOString() },
      },
    })
  );

  // In real system: Trigger vehicle door unlock via IoT Core
  return {
    statusCode: 200,
    body: JSON.stringify({
      message: "Authenticated! Doors unlocking...",
      passengerId: ride.passengerId,
    }),
  };
};
