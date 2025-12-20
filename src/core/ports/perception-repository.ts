import { PerceptionResult } from "@core/domain/types";

export interface PerceptionRepository {
  save(result: PerceptionResult): Promise<void>;
}
