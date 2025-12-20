export interface Label {
  name: string;
  confidence: number;
}

export interface PerceptionResult {
  imageKey: string;
  timestamp: Date;
  vehicleId: string;
  labels: Label[];
}
