import { userAccess } from "@fiscal-de-bolso/db/schema/access";
import { eq } from "drizzle-orm";
import { createInvitation } from "./modules/access/access.service";
import { db } from "./services";

const email = process.argv[2];
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
	throw new Error(
		"Informe o e-mail do administrador: pnpm bootstrap:admin <email>",
	);
}
const [admin] = await db
	.select({ userId: userAccess.userId })
	.from(userAccess)
	.where(eq(userAccess.role, "admin"))
	.limit(1);
if (admin) throw new Error("O administrador já foi criado");
await createInvitation(email, "admin");
console.log(`Convite inicial enviado para ${email}`);
