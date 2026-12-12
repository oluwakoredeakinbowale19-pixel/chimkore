import { notifyOwner } from "@lovable.dev/email-js";
import { createPublicSupabase } from "./public-supabase.server";
import type { WaitlistOutput } from "./waitlist.schema";

export async function saveWaitlistSignup(data: WaitlistOutput) {
  const supabase = createPublicSupabase();
  const id = crypto.randomUUID();
  const { error } = await supabase.from("waitlist").insert({
    id,
    full_name: data.full_name,
    phone: data.phone,
    email: data.email ? data.email : null,
    location: data.location,
    treats: data.treats ?? [],
    quantity: data.quantity,
    requests: data.requests ? data.requests : null,
    consent: data.consent,
  });

  if (error) {
    console.error("Waitlist insert failed", error);
    return { ok: false as const, error: "We couldn't save your details. Please try again." };
  }

  if (!data.trap) {
    const email = data.email?.trim();
    const lines = [
      "A new person joined the CHiMKORÈ pre-order waitlist.",
      "",
      `Name: ${data.full_name}`,
      `Phone / WhatsApp: ${data.phone}`,
      `Email: ${email || "Not provided"}`,
      `Location: ${data.location}`,
      `Treats: ${data.treats.length ? data.treats.join(", ") : "None selected"}`,
      `Preferred quantity: ${data.quantity}`,
      `Requests: ${data.requests?.trim() || "None"}`,
    ];

    try {
      await notifyOwner(
        {
          subject: "New CHiMKORÈ waitlist signup",
          text: lines.join("\n"),
          ...(email ? { replyTo: email } : {}),
        },
        {
          apiKey: process.env["LOVABLE_API_KEY"],
          idempotencyKey: `waitlist-signup-${id}`,
        },
      );
    } catch (notificationError) {
      console.error("Waitlist owner notification failed", notificationError);
    }
  }

  return { ok: true as const, error: null };
}