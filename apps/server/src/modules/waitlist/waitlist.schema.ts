import { z } from "@hono/zod-openapi";

export const waitlistInput = z.object({ email: z.email().max(254) });

export const waitlistRemovalRequestInput = waitlistInput;

export const waitlistRemovalConfirmInput = z.object({
	email: z.email().max(254),
	expiresAt: z.number().int().positive(),
	signature: z.string().min(1).max(128),
});

export type WaitlistRemovalConfirmInput = z.infer<
	typeof waitlistRemovalConfirmInput
>;
