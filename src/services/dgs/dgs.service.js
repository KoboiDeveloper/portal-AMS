import api from "../../lib/api";

/** DigitalSales — /dgs/mp/* (role DIGITAL_SALES / SUPERADMIN, guarded server side). */
const base = "/dgs/mp";

export const getDgsDashboard = (params = {}) => api.get(`${base}/dashboard`, { params });
export const getDgsReturDashboard = (params = {}) => api.get(`${base}/retur-dashboard`, { params });
export const getDgsMarketplaces = () => api.get(`${base}/marketplaces`);
export const getDgsProductAnalysis = (params = {}) =>
  api.get(`${base}/analisa-barang`, { params, timeout: 120000 });

export const getDgsPrasales = (params = {}) => api.get(`${base}/prasales`, { params });
export const getDgsPrasalesItems = (id) =>
  api.get(`${base}/prasales/${encodeURIComponent(id)}/items`);
export const postDgsPrasalesItemAction = (payload) =>
  api.post(`${base}/prasales/items/action`, payload);
export const postDgsPrasalesProses = (payload) => api.post(`${base}/prasales/proses`, payload);

export const getDgsAr = (idTrSalesHeader) =>
  api.get(`${base}/ar/${encodeURIComponent(idTrSalesHeader)}`);
export const postDgsArSave = (payload) => api.post(`${base}/ar/save`, payload);
export const postDgsArTemplate = (invoices) =>
  api.post(`${base}/ar/template`, { invoices }, { timeout: 180000 });
export const postDgsArUpload = (payload) =>
  api.post(`${base}/ar/upload`, payload, { timeout: 300000 });

export const postDgsArRealisasiSave = (payload) => api.post(`${base}/ar-realisasi/save`, payload);

export const getDgsKomisiInfo = () => api.get(`${base}/komisi/info`);
export const getDgsKomisi = (params = {}) => api.get(`${base}/komisi`, { params });
export const postDgsKomisi = (payload) => api.post(`${base}/komisi`, payload);
export const putDgsKomisi = (id, payload) =>
  api.put(`${base}/komisi/${encodeURIComponent(id)}`, payload);
export const postDgsKomisiDelete = (ids) => api.post(`${base}/komisi/delete`, { ids });

export const getDgsReturItem = (params = {}) => api.get(`${base}/retur/item`, { params });
export const getDgsReturImageLink = (path) =>
  api.get(`${base}/retur/image-link`, { params: { path } });
export const postDgsReturConfirm = (formData) =>
  api.post(`${base}/retur/confirm`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 180000,
  });

/** Shopee Open API proxy */
export const getDgsShopeeTokenStatus = () => api.get(`${base}/shopee/token-status`);
export const postDgsShopeeAuthCode = (body) =>
  api.post(`${base}/shopee/auth-code`, body, { timeout: 60000 });
export const getDgsShopeeOrders = (params = {}) =>
  api.get(`${base}/shopee/orders`, { params, timeout: 120000 });
export const getDgsShopeeReturns = (params = {}) =>
  api.get(`${base}/shopee/returns`, { params, timeout: 120000 });
export const getDgsShopeeEscrow = (orderSn) =>
  api.get(`${base}/shopee/escrow`, { params: { order_sn: orderSn }, timeout: 60000 });
export const getDgsShopeeItems = (params = {}) =>
  api.get(`${base}/shopee/items`, { params, timeout: 120000 });

/** TikTok Shop Open API proxy */
export const getDgsTiktokTokenStatus = () => api.get(`${base}/tiktok/token-status`);
export const exchangeDgsTiktokAuth = (code) =>
  api.post(`${base}/tiktok/auth/exchange`, { code }, { timeout: 60000 });
export const getDgsTiktokShops = () => api.get(`${base}/tiktok/shops`);
export const getDgsTiktokOrders = (params = {}) =>
  api.get(`${base}/tiktok/orders`, { params, timeout: 120000 });
export const getDgsTiktokOrderDetail = (params = {}) =>
  api.get(`${base}/tiktok/orders/detail`, { params, timeout: 60000 });
export const getDgsTiktokItems = (params = {}) =>
  api.get(`${base}/tiktok/items`, { params, timeout: 120000 });
export const getDgsTiktokReturns = (params = {}) =>
  api.get(`${base}/tiktok/returns`, { params, timeout: 120000 });
export const getDgsTiktokSettlement = (params = {}) =>
  api.get(`${base}/tiktok/settlement`, { params, timeout: 60000 });
export const postDgsTiktokFinanceSync = (body = {}) =>
  api.post(`${base}/tiktok/finance/sync`, body, { timeout: 300000 });
export const getDgsTiktokFinanceTransactions = (params = {}) =>
  api.get(`${base}/tiktok/finance/transactions`, { params, timeout: 120000 });
export const downloadDgsTiktokFinanceExport = (params = {}) =>
  api.get(`${base}/tiktok/finance/export`, { params, timeout: 300000, responseType: "blob" });
