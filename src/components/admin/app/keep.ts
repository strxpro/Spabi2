import { better, markOf, type Mark } from "@/lib/demo/mark";

/**
 * KOPIA DEMO W TELEFONIE WŁAŚCICIELA. Demo nie ma bazy ani płatnego magazynu, więc po dłuższej ciszy
 * strona może zacząć od nowa. Otwarty panel sam zapisuje bieżący stan w telefonie, a gdy zobaczy,
 * że strona wróciła do przykładów, oddaje jej ostatnią kopię razem ze zdjęciami.
 */
type State = Partial<Mark> & { t: Record<string, unknown[]> };
type Copy = { state: State; files: Record<string, Blob> };

const store = <T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>) =>
  new Promise<T>((ok, bad) => {
    const o = indexedDB.open("spabi-demo", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("kopia");
    o.onerror = () => bad(o.error);
    o.onsuccess = () => {
      const r = run(o.result.transaction("kopia", mode).objectStore("kopia"));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => bad(r.error);
    };
  });

export function keep(secret: string, onBack: () => void): () => void {
  const URL = "/api/admin/backup", head = { "x-admin-secret": secret };
  const get = async <T,>(q = "") => (await (await fetch(URL + q, { headers: head, cache: "no-store" })).json()) as { ok: boolean } & T;
  let copy: Copy | undefined, busy = false, soon = 0;

  const sync = async () => {
    if (busy || document.hidden) return;
    busy = true;
    try {
      copy ??= (await store<Copy | undefined>("readonly", (s) => s.get("demo"))) ?? undefined;
      const { ok, mark } = await get<{ mark: Mark }>("?mark");
      if (!ok || copy?.state.tag === mark.tag) return;
      if (copy && better(markOf(copy.state), mark)) {
        // najpierw zdjęcia, żeby po powrocie danych od razu było co pokazać
        for (const [key, b] of Object.entries(copy.files)) await fetch(`${URL}?file=${encodeURIComponent(key)}`, { method: "PUT", headers: { ...head, "content-type": b.type }, body: b });
        const r = (await (await fetch(URL, { method: "POST", headers: { ...head, "content-type": "application/json" }, body: JSON.stringify(copy.state) })).json()) as { ok: boolean };
        if (r.ok) onBack();
        return;
      }
      const { state } = await get<{ state: State }>();
      if (!state) return;
      const files: Copy["files"] = {};
      for (const [, key] of JSON.stringify(state.t).matchAll(/\/api\/demo\/media\/([\w./-]+)/g)) {
        if (files[key]) continue;
        const old = copy?.files[key];
        const r = old ? null : await fetch(`/api/demo/media/${key}`);
        const b = old ?? (r?.ok ? await r.blob() : null);
        if (b) files[key] = b;
      }
      copy = { state, files };
      await store("readwrite", (s) => s.put(copy, "demo"));
    } catch {
      // bez kopii panel działa tak samo, spróbuje za chwilę
    } finally {
      busy = false;
    }
  };

  const after = () => {
    clearTimeout(soon);
    soon = window.setTimeout(sync, 1500);
  };
  void sync();
  const t = setInterval(sync, 25_000);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("spabi-saved", after);
  return () => {
    clearInterval(t);
    clearTimeout(soon);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("spabi-saved", after);
  };
}
