import { aendern, zeileLoeschen } from "@/server/eintraege.ts";
import { leer, route } from "@/server/http.ts";
import { dokumentSchluessel, entfernen } from "@/server/speicher.ts";

export { OPTIONS } from "@/server/http.ts";

type P = { id: string };
const patch = aendern("dokumente");
export const PATCH = async (req: Request, { params }: { params: Promise<P> }) =>
  patch(req, { params: Promise.resolve({ ressource: "dokumente", id: (await params).id }) });

export const DELETE = route<P>(async ({ nutzerId, p }) => {
  await zeileLoeschen("dokumente", nutzerId, p.id);
  await entfernen([dokumentSchluessel(nutzerId, p.id)]);
  return leer();
});
