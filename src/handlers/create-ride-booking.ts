import { APIGatewayProxyHandler } from "aws-lambda";
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { randomInt } from "crypto";

const client = new DynamoDBClient({});
const TABLE_NAME = "RobotaxiRides";

export const handler: APIGatewayProxyHandler = async (event) => {
  // Extract authenticated user from Cognito authorizer
  const claims = event.requestContext.authorizer?.claims;
  if (!claims || !claims.sub) {
    return { statusCode: 401, body: JSON.stringify({ error: "Unauthorized" }) };
  }

  const passengerId = claims.sub; // Unique Cognito user ID

  const body = JSON.parse(event.body || "{}");
  const { vehicleId, pickup, dropoff } = body;

  if (!vehicleId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "vehicleId required" }),
    };
  }

  const rideId = crypto.randomUUID();
  const pin = randomInt(100000, 999999).toString().padStart(6, "0");

  const item = {
    rideId: { S: rideId },
    passengerId: { S: passengerId },
    vehicleId: { S: vehicleId },
    pin: { S: pin },
    status: { S: "pending" },
    pickupLocation: { S: JSON.stringify(pickup) },
    dropoffLocation: { S: JSON.stringify(dropoff) },
    createdAt: { S: new Date().toISOString() },
  };

  await client.send(new PutItemCommand({ TableName: TABLE_NAME, Item: item }));

  return {
    statusCode: 200,
    body: JSON.stringify({
      rideId,
      pin,
      message: "Ride booked! Use this PIN to board the vehicle.",
    }),
  };
};
