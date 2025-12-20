import { APIGatewayProxyHandler } from "aws-lambda";
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";
import { randomInt } from "crypto";

const client = new DynamoDBClient({});
const TABLE_NAME = "RobotaxiRides";

export const handler: APIGatewayProxyHandler = async (event) => {
  const body = JSON.parse(event.body || "{}");
  const { passengerId, vehicleId, pickup, dropoff } = body; // passengerId from Cognito JWT

  if (!passengerId || !vehicleId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Missing required fields" }),
    };
  }

  const rideId = crypto.randomUUID();
  const pin = randomInt(100000, 999999).toString(); // 6-digit PIN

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
      message: "Booking created - show PIN to vehicle",
    }),
  };
};
