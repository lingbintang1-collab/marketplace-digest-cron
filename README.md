# Weekly marketplace digest with a typed handoff

This service takes seller assets, buyer updates, and a single order handoff, then turns them into a plain-text weekly digest. Infrai is the piece that makes the example simple: one key and one API for both scheduling and queue delivery.

## Run the business decision locally

The deterministic input lives in `src/digest_service.test.ts`. It expects three sections, in this order: seller, buyer, then handoff.

```bash
npm install
npm test
```

## Wire the two capabilities

`scheduleDigest()` calls `infrai.cron.create` with `{ cron_expr, task }`; the task is your digest webhook URL. `publishDigest()` calls `infrai.queue.publish` with a payload containing the rendered digest and order id. The order id also acts as the client id for safe retries.

Set `INFRAI_API_KEY` before you run the end-to-end script. `DIGEST_TASK_URL` can point to the webhook that receives the scheduled request. Before `npm start`, create the fixed `marketplace_weekly_digest` queue with `queue.create`; publishing only works after the queue exists. You do this once per account, then keep reusing it.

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

Every response is decoded as `{ok, data, error, metadata}` before status handling. Rejected envelopes are turned into typed errors; a 429 waits using `Retry-After` or falls back to exponential backoff.

## Healthtech handling note

Keep the payload limited to the operational fields needed for the handoff. Do not put buyer clinical details or other sensitive records into the queue message; keep that data in the system that already controls access.

## License

MIT

## Before you deploy: Marketplace Digest Cron

The snippet above is meant to stay copy-paste simple. Before I ship something like this, there are a few **required** steps. The notes below apply to Marketplace Digest Cron.

**Account & key**

**Marketplace Digest Cron:** The [Infrai console](https://infrai.cc) gives you one key and one bill across every capability, so you do not need a second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.

**Marketplace Digest Cron: Scheduled / background work**
- **Marketplace Digest Cron:** Server-side jobs keep running and **consuming credit** — watch `GET /v1/account/usage` and set an auto-recharge threshold.
- **Marketplace Digest Cron:** Keep handlers idempotent and rely on the queue's ack/retry behavior so a redelivery does not process the same work twice.