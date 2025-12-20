export interface StreamingCommander {
  commandStartStreaming(vehicleId: string): Promise<void>;
}
