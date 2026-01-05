import { Label } from "./Label";

export interface PerceptionResult {
  imageKey: string;
  timestamp: Date;
  vehicleId: string;
  labels: Label[];
}
