import React, { useCallback, useEffect, useMemo, useState } from "react";
import { getDgsTiktokTokenStatus } from "../../../../services/dgs/dgs.service";
import { isSuccess } from "../../../../lib/response";

/** Brand target untuk authorize multi-shop TikTok. */
export const TIKTOK_BRANDS = [
  {
    key: "celcius_men",
    label: "Celcius Men",
    match: (name, brand) => {
      const n = `${brand || ""} ${name || ""}`.toLowerCase();
      if (n.includes("woman")) return false;
      return (
        n.includes("celcius men") ||
        n.includes("celsius men") ||
        n.includes("celciusmen") ||
        n.includes("celsiusmen") ||
        ((n.includes("celcius") || n.includes("celsius")) && !n.includes("woman"))
      );
    },
  },
  {
    key: "celcius_woman",
    label: "Celcius Woman",
    match: (name, brand) => {
      const n = `${brand || ""} ${name || ""}`.toLowerCase();
      return n.includes("woman");
    },
  },
  {
    key: "mississippi",
    label: "Mississippi",
    match: (name, brand) => `${brand || ""} ${name || ""}`.toLowerCase().includes("mississippi"),
  },
  {
    key: "queensland",
    label: "Queensland",
    match: (name, brand) => `${brand || ""} ${name || ""}`.toLowerCase().includes("queensland"),
  },
];

const shopConnected = (shop) =>
  String(shop?.status_auth || "").toLowerCase() === "yes" &&
  String(shop?.status_token || "").toUpperCase() === "TOKEN AKTIF";

/** Checklist brand + tombol auth di bawah menu TikTok. */
const TikTokAuthNavPanel = () => {
  const [shops, setShops] = useState([]);
  const [authUrl, setAuthUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await getDgsTiktokTokenStatus();
      if (!isSuccess(res)) {
        setErr(res?.responseMessage || "Gagal cek auth TikTok");
        setShops([]);
        return;
      }
      const data = res.data || {};
      setShops(Array.isArray(data.shops) ? data.shops : []);
      setAuthUrl(data.auth_url || "");
    } catch (e) {
      setErr(e?.responseMessage || e?.message || "Gagal cek auth");
      setShops([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  const rows = useMemo(
    () =>
      TIKTOK_BRANDS.map((b) => {
        const hit = shops.find((s) => b.match(s.shop_name, s.brand_label));
        const done = hit ? shopConnected(hit) || hit.status_auth === "yes" : false;
        return { ...b, done, shop: hit || null };
      }),
    [shops]
  );

  const doneCount = rows.filter((r) => r.done).length;

  return (
    <div className="dgs-tt-auth">
      <div className="dgs-subnav__divider" role="separator" />
      <div className="dgs-tt-auth__head">
        <span className="dgs-tt-auth__title">Auth toko</span>
        <span className="dgs-tt-auth__meta">
          {loading ? "…" : `${doneCount}/${rows.length}`}
        </span>
      </div>
      {err ? <div className="dgs-tt-auth__err">{err}</div> : null}
      <ul className="dgs-tt-auth__list">
        {rows.map((r) => (
          <li key={r.key} className={`dgs-tt-auth__row${r.done ? " is-done" : ""}`}>
            <span className="dgs-tt-auth__check" aria-hidden="true">
              {r.done ? "✓" : "○"}
            </span>
            <span className="dgs-tt-auth__label">{r.label}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="dgs-tt-auth__btn"
        disabled={!authUrl || loading}
        title={
          doneCount >= rows.length
            ? "Authorize ulang / tambah shop"
            : "Authorize brand yang belum terhubung"
        }
        onClick={() => {
          if (!authUrl) return;
          window.open(authUrl, "_blank", "noopener,noreferrer");
        }}
      >
        {doneCount >= rows.length ? "Authorize ulang" : "Auth brand lain"}
      </button>
      <button type="button" className="dgs-tt-auth__refresh" onClick={refresh} disabled={loading}>
        {loading ? "Memuat…" : "Refresh status"}
      </button>
    </div>
  );
};

export default TikTokAuthNavPanel;
