import React, { useCallback, useEffect, useState } from "react";
import { RSelect } from "../../../../components/Component";
import {
  exchangeDgsTiktokAuth,
  getDgsTiktokTokenStatus,
} from "../../../../services/dgs/dgs.service";
import { isSuccess } from "../../../../lib/response";
import { ScBtn, ScNotice } from "../sc";

const selectStyles = {
  control: (base) => ({
    ...base,
    minHeight: 34,
    height: 34,
    fontSize: "0.8125rem",
    borderColor: "var(--sc-border, #e3e5e7)",
    borderRadius: 4,
    minWidth: 220,
  }),
  valueContainer: (base) => ({ ...base, padding: "0 8px", height: 32 }),
  indicatorsContainer: (base) => ({ ...base, height: 32 }),
  menu: (base) => ({ ...base, zIndex: 40, fontSize: "0.8125rem" }),
};

/** Status token + authorize + shop picker (multi-brand TikTok). */
const TikTokTokenBanner = ({ shopId, onShopChange }) => {
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");
  const [exchanging, setExchanging] = useState(false);

  const refresh = useCallback(async () => {
    setErr("");
    try {
      const res = await getDgsTiktokTokenStatus();
      if (!isSuccess(res)) {
        setErr(res?.responseMessage || "Gagal cek token TikTok");
        return null;
      }
      const data = res.data || {};
      setInfo(data);
      return data;
    } catch (e) {
      setErr(e?.responseMessage || e?.message || "Gagal cek token");
      return null;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    refresh().then((data) => {
      if (!alive || !data || !onShopChange) return;
      const shops = Array.isArray(data.shops) ? data.shops : [];
      if (!shopId && shops.length) {
        onShopChange(String(shops[0].shop_id || ""));
      }
    });
    return () => {
      alive = false;
    };
  }, [refresh, onShopChange, shopId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code") || params.get("auth_code");
    if (!code) return undefined;
    let alive = true;
    setExchanging(true);
    exchangeDgsTiktokAuth(code)
      .then(async (res) => {
        if (!alive) return;
        if (!isSuccess(res)) {
          setErr(res?.responseMessage || "Gagal tukar auth code TikTok");
          return;
        }
        const data = await refresh();
        const shops = Array.isArray(data?.shops) ? data.shops : [];
        if (shops.length && onShopChange) onShopChange(String(shops[0].shop_id || ""));
        const url = new URL(window.location.href);
        url.searchParams.delete("code");
        url.searchParams.delete("auth_code");
        url.searchParams.delete("state");
        window.history.replaceState({}, "", url.pathname + url.search);
      })
      .catch((e) => {
        if (alive) setErr(e?.responseMessage || e?.message || "Gagal tukar auth code");
      })
      .finally(() => {
        if (alive) setExchanging(false);
      });
    return () => {
      alive = false;
    };
  }, [refresh, onShopChange]);

  if (err) {
    return <ScNotice tone="danger">{err}</ScNotice>;
  }
  if (!info || exchanging) {
    return (
      <ScNotice tone="info">
        {exchanging ? "Menyimpan otorisasi TikTok…" : "Memeriksa koneksi TikTok…"}
      </ScNotice>
    );
  }

  const shops = Array.isArray(info.shops) ? info.shops : [];
  const opts = shops.map((s) => ({
    value: String(s.shop_id || ""),
    label: `${s.brand_label || s.shop_name || s.shop_id}${
      s.status_token === "TOKEN AKTIF" ? "" : " (expired)"
    }`,
  }));
  const ok = info.status_auth === "yes" && info.status_token === "TOKEN AKTIF";
  const selected = opts.find((o) => o.value === String(shopId || "")) || null;

  return (
    <div className="dgs-shopee-token" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <ScNotice tone={ok ? "info" : "warn"}>
        {ok
          ? `Token aktif · ${info.shop_count || shops.length} shop`
          : `${info.status_token || "Belum terhubung"} · autentikasi TikTok diperlukan`}
      </ScNotice>
      {opts.length > 0 && typeof onShopChange === "function" ? (
        <RSelect
          styles={selectStyles}
          options={opts}
          value={selected}
          placeholder="Pilih shop"
          onChange={(o) => onShopChange(o?.value || "")}
        />
      ) : null}
      {!ok && info.auth_url ? (
        <ScBtn
          variant="soft"
          onClick={() => window.open(info.auth_url, "_blank", "noopener,noreferrer")}
        >
          Authentikasi Shop
        </ScBtn>
      ) : null}
      {ok && info.auth_url ? (
        <ScBtn
          variant="soft"
          onClick={() => window.open(info.auth_url, "_blank", "noopener,noreferrer")}
        >
          Authorize ulang
        </ScBtn>
      ) : null}
    </div>
  );
};

export default TikTokTokenBanner;
