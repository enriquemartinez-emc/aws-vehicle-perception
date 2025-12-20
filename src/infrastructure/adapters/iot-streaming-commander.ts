import {
  IoTDataPlaneClient,
  PublishCommand,
} from "@aws-sdk/client-iot-data-plane";
import { StreamingCommander } from "@core/ports/streaming-commander";

const client = new IoTDataPlaneClient({}); // Endpoint auto-configured in Lambda

export class IoTStreamingCommander implements StreamingCommander {
  async commandStartStreaming(vehicleId: string): Promise<void> {
    const payload = JSON.stringify({
      command: "start_live_stream",
      meetingId: crypto.randomUUID(),
    });

    await client.send(
      new PublishCommand({
        topic: `commands/${vehicleId}`,
        qos: 1,
        payload: payload,
      })
    );
  }
}
