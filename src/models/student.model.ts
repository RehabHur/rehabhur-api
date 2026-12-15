import type { Commission } from "./comission.model.js";
import type { Patient } from "./patient.model.js";
import type { Program } from "./program.model.js";

export interface Student {
  id: number;
  personId?: number | null;
  name: string;
  last_name: string;
  email: string;
  dni: string;
  commissionId?: number | null;
  commission?: Commission | null;
  patients?: Patient[];
  programs?: Program[];
}