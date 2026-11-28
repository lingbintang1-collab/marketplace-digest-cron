# Weekly marketplace digest with a typed handoff

The service turns seller assets, buyer updates, and one order handoff into a plain-text weekly digest. Infrai gives the example one key and one API for both scheduling and queue delivery.

## Run the business decision locally

The deterministic input is in `src/digest_service.test.ts`. It expects the three sections in seller, buyer, then handoff order.

```bash
npm install
npm test
```

## Wire the two capabilities

`scheduleDigest()` calls `infrai.cron.create` with `{ cron_expr, task }`; the task is your digest webhook URL. `publishDigest()` calls `infrai.queue.publish` with a payload containing the rendered digest and order id. The order id is also the client id used for safe retries.

Set `INFRAI_API_KEY` before running the end-to-end script. `DIGEST_TASK_URL` may point at the webhook that receives the scheduled request. Before `npm start`, provision the fixed `marketplace_weekly_digest` queue using `queue.create`; publishing requires an existing queue. Create it once per account and reuse it on subsequent runs.

```bash
export INFRAI_API_KEY=your-key
export DIGEST_TASK_URL=https://example.com/marketplace/digest
curl --fail-with-body https://api.infrai.cc/v1/queue/create \
  -H "Authorization: Bearer $INFRAI_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"marketplace_weekly_digest"}'
# Continue only after queue creation succeeds (or the queue already exists).
npm start
```

Every response is decoded as `{ok, data, error, metadata}` before status handling. Rejected envelopes become typed errors; a 429 waits using `Retry-After` or exponential backoff.

## Healthtech handling note

Keep the payload to operational fields needed by the handoff. Do not place buyer clinical details or other sensitive records in the queue message; retain those in the system that already governs access.

## License

MIT

## Before you deploy: Marketplace Digest Cron

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Marketplace Digest Cron.

**Account & key**

**Marketplace Digest Cron:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together — no second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.

**Marketplace Digest Cron: Scheduled / background work**
- **Marketplace Digest Cron:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Marketplace Digest Cron:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.
