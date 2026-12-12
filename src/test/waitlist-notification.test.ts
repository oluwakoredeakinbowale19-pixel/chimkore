import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitlistSchema } from "@/lib/waitlist.schema";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  insert: vi.fn(),
  notifyOwner: vi.fn(),
}));

vi.mock("@/lib/public-supabase.server", () => ({
  createPublicSupabase: () => ({ from: mocks.from }),
}));
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: mocks.notifyOwner }));

import { saveWaitlistSignup } from "@/lib/waitlist-notification.server";

const signup = waitlistSchema.parse({
  full_name: "Ada Obi",
  phone: "0802 400 9551",
  email: "ada@example.com",
  location: "Lekki",
  treats: ["Glazed Puff-Puff"],
  quantity: "Single Box",
  requests: "",
  consent: true,
});

describe("waitlist owner notification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.insert.mockResolvedValue({ error: null });
    mocks.from.mockReturnValue({ insert: mocks.insert });
    mocks.notifyOwner.mockResolvedValue({ sent: true });
  });

  it("notifies the owner only after the new signup is stored", async () => {
    let signupWasStored = false;
    mocks.insert.mockImplementation(async () => {
      signupWasStored = true;
      return { error: null };
    });
    mocks.notifyOwner.mockImplementation(async () => {
      expect(signupWasStored).toBe(true);
      return { sent: true };
    });

    const result = await saveWaitlistSignup(signup);

    expect(result).toEqual({ ok: true, error: null });
    expect(mocks.notifyOwner).toHaveBeenCalledTimes(1);
    expect(mocks.notifyOwner).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: "New CHiMKORÈ waitlist signup",
        text: expect.stringContaining("Name: Ada Obi"),
        replyTo: "ada@example.com",
      }),
      expect.objectContaining({ idempotencyKey: expect.stringMatching(/^waitlist-signup-/) }),
    );
  });

  it("stores a honeypot signup without sending an owner notification", async () => {
    const result = await saveWaitlistSignup({ ...signup, trap: "company website" });

    expect(result).toEqual({ ok: true, error: null });
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.notifyOwner).not.toHaveBeenCalled();
  });

  it("does not notify the owner when saving the signup fails", async () => {
    mocks.insert.mockResolvedValue({ error: new Error("Insert failed") });

    const result = await saveWaitlistSignup(signup);

    expect(result).toEqual({ ok: false, error: "We couldn't save your details. Please try again." });
    expect(mocks.notifyOwner).not.toHaveBeenCalled();
  });
});