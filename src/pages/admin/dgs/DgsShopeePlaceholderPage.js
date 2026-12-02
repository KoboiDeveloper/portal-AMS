import React from "react";
import { useLocation } from "react-router-dom";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { ScEmptyState, ScPageHeader } from "./sc";
import DgsContentShell from "./shell/DgsContentShell";
import "./dgs.css";

const TITLE_BY_PATH = {
  "/dgs/shopee/pesanan": "Pesanan Shopee",
  "/dgs/shopee/barang": "Barang Shopee",
  "/dgs/shopee/penjualan": "Penjualan Shopee",
  "/dgs/shopee/retur": "Retur Shopee",
  "/dgs/tiktok/pesanan": "Pesanan TikTok",
  "/dgs/tiktok/barang": "Barang TikTok",
  "/dgs/tiktok/penjualan": "Penjualan TikTok",
  "/dgs/tiktok/retur": "Retur TikTok",
};

/** Stub menu channel (Shopee / TikTok) — struktur nav sudah ada; isi diganti nanti. */
const DgsShopeePlaceholderPage = () => {
  const { pathname } = useLocation();
  const key = Object.keys(TITLE_BY_PATH).find((p) => pathname.includes(p));
  const title = (key && TITLE_BY_PATH[key]) || "Channel";
  const channel = pathname.includes("/tiktok/") ? "TikTok" : pathname.includes("/shopee/") ? "Shopee" : "Channel";

  return (
    <DgsContentShell>
      <Head title={`${title} | DigitalSales`} />
      <Content>
        <ScPageHeader title={title} description={`Menu ${channel}`} />
        <ScEmptyState
          title="Segera hadir"
          hint="Halaman ini masih placeholder. List menu final akan diisi kemudian."
        />
      </Content>
    </DgsContentShell>
  );
};

export default DgsShopeePlaceholderPage;
