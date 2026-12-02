import React, { useEffect, useState } from "react";
import { getDgsShopeeTokenStatus } from "../../../../services/dgs/dgs.service";
import { isSuccess } from "../../../../lib/response";
import { ScBtn, ScNotice } from "../sc";

/** Status token + link autentikasi shop (parity shopeeConnect). */
const ShopeeTokenBanner = () => {
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    getDgsShopeeTokenStatus()
      .then((res) => {
        if (!alive) return;
        if (!isSuccess(res)) {
          setErr(res?.responseMessage || "Gagal cek token Shopee");
          return;
        }
        setInfo(res.data || {});
      })
      .catch((e) => {
        if (alive) setErr(e?.responseMessage || e?.message || "Gagal cek token");
      });
    return () => {
      alive = false;
    };
  }, []);

  if (err) {
    return <ScNotice tone="danger">{err}</ScNotice>;
  }
  if (!info) {
    return <ScNotice tone="info">Memeriksa koneksi Shopee…</ScNotice>;
  }

  const ok = info.status_auth === "yes" && info.status_token === "TOKEN AKTIF";
  return (
    <div className="dgs-shopee-token">
      <ScNotice tone={ok ? "info" : "warn"}>
        {ok
          ? `Token aktif · shop ${info.shop_id || "—"} · usia ~${info.age_minutes ?? "—"} menit`
          : `${info.status_token || "Belum terhubung"} · autentikasi shop diperlukan`}
      </ScNotice>
      {!ok && info.auth_url ? (
        <ScBtn
          variant="soft"
          onClick={() => window.open(info.auth_url, "_blank", "noopener,noreferrer")}
        >
          Authentikasi Shop
        </ScBtn>
      ) : null}
    </div>
  );
};

export default ShopeeTokenBanner;
