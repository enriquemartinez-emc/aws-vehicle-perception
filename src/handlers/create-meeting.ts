import { APIGatewayProxyHandler } from "aws-lambda";
import {
  ChimeSDKMeetingsClient,
  CreateMeetingCommand,
  CreateAttendeeCommand,
} from "@aws-sdk/client-chime-sdk-meetings";

const client = new ChimeSDKMeetingsClient({ region: "us-east-1" }); // Choose low-latency region

export const handler: APIGatewayProxyHandler = async (event) => {
  const body = event.body ? JSON.parse(event.body) : {};
  const { vehicleId } = body;

  if (!vehicleId) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "vehicleId required" }),
    };
  }

  const externalMeetingId = `vehicle-perception-${vehicleId}-${Date.now()}`; // Unique & meaningful

  try {
    const meetingResponse = await client.send(
      new CreateMeetingCommand({
        ClientRequestToken: externalMeetingId, // Idempotency
        ExternalMeetingId: externalMeetingId, // ← REQUIRED in latest API
        MediaRegion: "us-east-1", // Low latency
      })
    );

    const meetingId = meetingResponse.Meeting?.MeetingId!;

    // Create attendee for vehicle (publisher)
    const vehicleAttendee = await client.send(
      new CreateAttendeeCommand({
        MeetingId: meetingId,
        ExternalUserId: `vehicle-${vehicleId}`,
      })
    );

    // Create attendee for dashboard (viewer) - or generate multiple
    const dashboardAttendee = await client.send(
      new CreateAttendeeCommand({
        MeetingId: meetingId,
        ExternalUserId: "fleet-dashboard",
      })
    );

    return {
      statusCode: 200,
      body: JSON.stringify({
        meetingId,
        vehicleJoinInfo: {
          Meeting: meetingResponse.Meeting,
          Attendee: vehicleAttendee.Attendee,
        },
        dashboardJoinInfo: {
          Meeting: meetingResponse.Meeting,
          Attendee: dashboardAttendee.Attendee,
        },
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Failed to create meeting" }),
    };
  }
};
