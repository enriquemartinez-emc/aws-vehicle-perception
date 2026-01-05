import { PerceptionResult } from "@core/domain/PerceptionResult";

export interface PerceptionRepository {
  save(result: PerceptionResult): Promise<void>;
}
