import { createServerFn } from "@tanstack/react-start";
import { waitlistSchema } from "./waitlist.schema";
import { saveWaitlistSignup } from "./waitlist-notification.server";

export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => waitlistSchema.parse(data))
  .handler(async ({ data }) => saveWaitlistSignup(data));
