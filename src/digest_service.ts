import { infrai } from "./infrai.ts";
import { z } from "zod";

export type DigestInput = {
  sellerAssets: string[];
  buyerUpdates: string[];
  orderHandoff: { orderId: string; destination: string };
};

export const digestRequest = z.object({
  sellerAssets: z.array(z.string()),
  buyerUpdates: z.array(z.string()),
  orderHandoff: z.object({ orderId: z.string(), destination: z.string() })
});

export function buildDigest(input: DigestInput): string {
  const sections = [
    `Seller assets: ${input.sellerAssets.join(", ") || "none"}`,
    `Buyer updates: ${input.buyerUpdates.join(", ") || "none"}`,
    `Order handoff ${input.orderHandoff.orderId} -> ${input.orderHandoff.destination}`
  ];
  return sections.join("\n");
}

export async function scheduleDigest(taskUrl: string): Promise<string> {
  const result = await infrai.cron.create({ cron_expr: "0 9 * * 1", task: taskUrl });
  return result.job_id;
}

export async function publishDigest(input: DigestInput): Promise<string> {
  const validatedInput = digestRequest.parse(input) as DigestInput;
  const digest = buildDigest(validatedInput);
  const result = await infrai.queue.publish("marketplace_weekly_digest", `marketplace_weekly_digest\n${digest}`, `digest-${validatedInput.orderHandoff.orderId}`);
  return result.message_id;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const taskUrl = process.env.DIGEST_TASK_URL ?? "https://example.com/marketplace/digest";
  const input: DigestInput = { sellerAssets: ["catalog refresh"], buyerUpdates: ["new saved search"], orderHandoff: { orderId: "order-1042", destination: "fulfillment" } };
  console.log({ jobId: await scheduleDigest(taskUrl), messageId: await publishDigest(input), digest: buildDigest(input) });
}
