import { createAuth } from "@fiscal-de-bolso/auth";
import { createDb } from "@fiscal-de-bolso/db";

import { ENV } from "./env.server";

export const db = createDb(ENV);
export const auth = createAuth(ENV, db);
