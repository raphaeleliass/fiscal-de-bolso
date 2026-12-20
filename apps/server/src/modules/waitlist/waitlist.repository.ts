import type { Database } from "@fiscal-de-bolso/db";
import { waitlist } from "@fiscal-de-bolso/db/schema/waitlist";

import { desc, eq } from "drizzle-orm";

export class WaitlistRepository {
	constructor(private readonly db: Database) {}

	list(offset: number, limit: number) {
		return this.db
			.select()
			.from(waitlist)
			.orderBy(desc(waitlist.createdAt), waitlist.email)
			.limit(limit)
			.offset(offset);
	}

	async create(email: string) {
		await this.db.insert(waitlist).values({ email }).onConflictDoNothing();
	}

	async exists(email: string) {
		const [entry] = await this.db
			.select({ email: waitlist.email })
			.from(waitlist)
			.where(eq(waitlist.email, email))
			.limit(1);
		return Boolean(entry);
	}

	async remove(email: string) {
		await this.db.delete(waitlist).where(eq(waitlist.email, email));
	}
}
