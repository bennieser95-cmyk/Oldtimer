import { createAuthClient } from "better-auth/react";
import { fetchMitFrist } from "@oldtimer/shared/anmeldung";

/** Gleiche Adresse wie die Webseite, daher ohne baseURL. */
export const authClient = createAuthClient({ fetchOptions: { customFetchImpl: fetchMitFrist } });
