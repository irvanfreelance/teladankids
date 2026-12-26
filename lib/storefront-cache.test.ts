import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyUnpaidPaymentFailure,
  invalidateStorefrontCache,
  isMidtransUnpaidFailure,
  isOrchestratorUnpaidFailure,
  shouldReleaseUnpaidOrder,
} from "./storefront-cache";

describe("storefront cache invalidation", () => {
  it("menghapus products:* dan menandai layout toko", async () => {
    const redis: string[][] = [];
    const paths: string[] = [];
    const tags: string[] = [];
    const result = await invalidateStorefrontCache({
      invalidate: async (...patterns) => {
        redis.push(patterns);
      },
      revalidatePath: (path) => {
        paths.push(path);
      },
      revalidateTag: (tag) => {
        tags.push(tag);
      },
    });
    assert.deepEqual(redis, [["products:*"]]);
    assert.ok(paths.includes("/"));
    assert.deepEqual(result.redis, ["products:*"]);
    assert.equal(tags.length, 0);
  });

  it("ikut menghapus payment:* dan tag settings bila diminta", async () => {
    const redis: string[][] = [];
    await invalidateStorefrontCache(
      {
        invalidate: async (...patterns) => {
          redis.push(patterns);
        },
        revalidatePath: () => undefined,
        revalidateTag: () => undefined,
      },
      { payment: true, settings: true },
    );
    assert.deepEqual(redis[0], ["products:*", "payment:*"]);
  });

  it("tidak melempar bila revalidate dipanggil di luar request Next.js", async () => {
    await invalidateStorefrontCache({
      invalidate: async () => undefined,
      revalidatePath: () => {
        throw new Error("outside request");
      },
      revalidateTag: () => {
        throw new Error("outside request");
      },
    });
  });
});

describe("payment failure stock release", () => {
  it("mengenali expire/cancel/deny Midtrans dan event orchestrator", () => {
    assert.equal(isMidtransUnpaidFailure("expire"), true);
    assert.equal(isMidtransUnpaidFailure("cancel"), true);
    assert.equal(isMidtransUnpaidFailure("deny"), true);
    assert.equal(isMidtransUnpaidFailure("settlement"), false);
    assert.equal(isOrchestratorUnpaidFailure("payment.expired", "EXPIRED"), true);
    assert.equal(isOrchestratorUnpaidFailure("payment.failed", "FAILED"), true);
    assert.equal(isOrchestratorUnpaidFailure("payment.failed", "CANCELLED"), true);
    assert.equal(isOrchestratorUnpaidFailure("payment.paid", "PAID"), false);
  });

  it("melepas stok dan invalidasi hanya untuk pesanan unpaid", async () => {
    let released = 0;
    let invalidated = 0;
    const unpaid = await applyUnpaidPaymentFailure({
      orderStatus: "unpaid",
      paymentFailed: true,
      release: async () => {
        released += 1;
        return true;
      },
      invalidate: async () => {
        invalidated += 1;
      },
    });
    assert.deepEqual(unpaid, { cancelled: true, invalidated: true });
    assert.equal(released, 1);
    assert.equal(invalidated, 1);

    const paid = await applyUnpaidPaymentFailure({
      orderStatus: "paid",
      paymentFailed: true,
      release: async () => {
        released += 1;
        return true;
      },
      invalidate: async () => {
        invalidated += 1;
      },
    });
    assert.deepEqual(paid, { cancelled: false, invalidated: false });
    assert.equal(released, 1);
    assert.equal(shouldReleaseUnpaidOrder("paid", true), false);
  });
});
