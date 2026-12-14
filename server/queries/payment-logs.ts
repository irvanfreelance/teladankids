import "server-only";
import { db, type Db } from "@/server/db/client";

export async function insertPaymentLog(
  p: { orderNumber: string; endpoint: string; type: string; request: string; response: string; httpStatus: number },
  exec: Db = db,
): Promise<void> {
  await exec.query(
    `INSERT INTO payment_logs (order_number, endpoint, type, request_payload, response_payload, http_status)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [p.orderNumber, p.endpoint, p.type, p.request, p.response, p.httpStatus],
  );
}
