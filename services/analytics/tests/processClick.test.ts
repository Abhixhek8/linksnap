import { Prisma } from "@prisma/client";
import { prisma } from "../src/db";
import { processClick } from "../src/processClick";

jest.mock("../src/db", () => ({
  prisma: {
    processedEvent: { findUnique: jest.fn(), create: jest.fn() },
    dailyClick: { upsert: jest.fn() },
    referrerStat: { upsert: jest.fn() },
    deviceStat: { upsert: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const findEvent = prisma.processedEvent.findUnique as jest.Mock;
const transaction = prisma.$transaction as jest.Mock;

const event = { linkId: "l1", clickedAt: "2026-12-14T23:30:00.000Z", referrer: "", userAgent: "curl/8" };

beforeEach(() => {
  findEvent.mockResolvedValue(null);
  transaction.mockResolvedValue([]);
});

describe("processClick", () => {
  it("counts a new event under its UTC day", async () => {
    await processClick("1-0", event);

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(prisma.dailyClick.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ create: { linkId: "l1", date: new Date("2026-12-14"), count: 1 } }),
    );
  });

  it("does not count the same event twice", async () => {
    findEvent.mockResolvedValue({ id: "1-0" });
    await processClick("1-0", event);
    expect(transaction).not.toHaveBeenCalled();
  });

  it("skips an invalid event", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    await processClick("1-0", { linkId: "l1" });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("drops a click for a deleted link", async () => {
    transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("fk", { code: "P2003", clientVersion: "7" }),
    );
    await expect(processClick("1-0", event)).resolves.toBeUndefined();
  });

  it("throws on other errors, so the event is retried", async () => {
    transaction.mockRejectedValue(new Error("database down"));
    await expect(processClick("1-0", event)).rejects.toThrow("database down");
  });
});
