import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { postDgsShopeeAuthCode } from "../../../../services/dgs/dgs.service";
import { isSuccess } from "../../../../lib/response";
import { ScNotice } from "../sc";

/**
 * Tangkap callback otorisasi Shopee (?code=&shop_id=) yang redirect ke /dgs/dashboard,
 * lalu tukar code jadi token di backend. Callback TikTok tidak membawa shop_id, jadi tidak tertangkap di sini.
 */
const ShopeeAuthCallback = () => {
  const started = useRef(false);
  const [state, setState] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const shopId = params.get("shop_id");
    return code && shopId ? { status: "loading", msg: "", shopId, code } : { status: "idle" };
  });

  useEffect(() => {
    // Guard: code Shopee hanya bisa dipakai sekali (StrictMode menjalankan effect dua kali).
    if (started.current || state.status !== "loading") return;
    started.current = true;

    const url = new URL(window.location.href);
    url.searchParams.delete("code");
    url.searchParams.delete("shop_id");
    url.searchParams.delete("main_account_id");
    window.history.replaceState({}, "", url.pathname + url.search);

    const { code, shopId } = state;
    postDgsShopeeAuthCode({ code, shop_id: shopId })
      .then((res) => {
        if (!isSuccess(res)) {
          const msg = res?.responseMessage || "Gagal tukar auth code Shopee";
          setState({ status: "err", msg, shopId });
          toast.error(msg);
          return;
        }
        const msg = `Shopee shop ${shopId} terhubung`;
        setState({ status: "ok", msg, shopId });
        toast.success(msg);
      })
      .catch((e) => {
        const msg = e?.responseMessage || e?.message || "Gagal tukar auth code Shopee";
        setState({ status: "err", msg, shopId });
        toast.error(msg);
      });
  }, [state]);

  if (state.status === "loading") {
    return <ScNotice tone="info">Menyimpan otorisasi Shopee shop {state.shopId}…</ScNotice>;
  }
  if (state.status === "err") {
    return <ScNotice tone="danger">{state.msg}</ScNotice>;
  }
  return null;
};

export default ShopeeAuthCallback;
