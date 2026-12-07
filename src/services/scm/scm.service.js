import api from "../../lib/scmApi";

const formConfig = {
  transformRequest: [
    (data, headers) => {
      if (headers && typeof headers.delete === "function") {
        headers.delete("Content-Type");
      } else if (headers) {
        delete headers["Content-Type"];
      }
      return data;
    },
  ],
};

export const getScmHealth = () => api.get("/health");

export const getScmPortalSession = () => api.get("/portal/me");
export const getScmProfile = () => api.get("/profile");
export const changeScmProfilePassword = (body) => api.post("/profile/password", body);
export const uploadScmProfilePhoto = (formData) => api.post("/profile/photo", formData, formConfig);

export const listBrands = () => api.get("/master/brands");

export const getBrand = (id) => api.get(`/master/brands/${id}`);

export const createBrand = (formData) => api.post("/master/brands", formData, formConfig);

export const updateBrand = (id, formData) => api.post(`/master/brands/${id}`, formData, formConfig);

export const getBrandLogo = (id) => api.get(`/master/brands/${id}/logo`, { responseType: "blob" });

export const listMaster = (slug, params) => api.get(`/master/${slug}`, { params });

export const getMasterMeta = (slug) => api.get(`/master/${slug}/meta`);

export const getMasterFieldOptions = (slug, field, params = {}) =>
  api.get(`/master/${slug}/options/${field}`, { params });

export const getMaster = (slug, id) => api.get(`/master/${slug}/${id}`);

export const saveMaster = (slug, id, formData) =>
  api.post(id ? `/master/${slug}/${id}` : `/master/${slug}`, formData, formConfig);

export const getMasterFile = (slug, id) => api.get(`/master/${slug}/${id}/file`, { responseType: "blob" });

export const getPurchaseMeta = () => api.get("/purchases/meta");

export const listPurchases = (params) => api.get("/purchases", { params });

export const getPurchase = (id) => api.get(`/purchases/${id}`);

export const createPurchase = (body) => api.post("/purchases", body);

export const updatePurchase = (id, body) => api.post(`/purchases/${id}`, body);

export const createPurchaseLine = (id, body) => api.post(`/purchases/${id}/lines`, body);

export const updatePurchaseLine = (id, lineId, body) => api.post(`/purchases/${id}/lines/${lineId}`, body);

export const deletePurchaseLine = (id, lineId) => api.delete(`/purchases/${id}/lines/${lineId}`);

export const lookupPurchaseSuppliers = (q) => api.get("/purchases/lookups/suppliers", { params: { q } });

export const lookupPurchaseArticles = (q) => api.get("/purchases/lookups/articles", { params: { q } });

export const lookupPurchasePlu = (supplier, q) => api.get("/purchases/lookups/plu", { params: { supplier, q } });

export const lookupPurchasePluDetail = (plu) => api.get(`/purchases/lookups/plu/${plu}`);

export const submitPurchase = (id, body) => api.post(`/purchases/${id}/submit`, body);

export const cancelPurchase = (id, body) => api.post(`/purchases/${id}/cancel`, body);

export const approvePurchase = (id, body) => api.post(`/purchases/${id}/approve`, body);

export const rejectPurchase = (id, body) => api.post(`/purchases/${id}/reject`, body);

export const updatePurchaseReceivedDate = (id, body) => api.post(`/purchases/${id}/received-date`, body);

export const updatePurchaseRealisasiLine = (id, lineId, body) =>
  api.post(`/purchases/${id}/lines/${lineId}/realisasi`, body);

export const getReturMeta = () => api.get("/returs/meta");

export const listReturs = (params) => api.get("/returs", { params });

export const getRetur = (id) => api.get(`/returs/${id}`);

export const createRetur = (body) => api.post("/returs", body);

export const createReturLine = (id, body) => api.post(`/returs/${id}/lines`, body);

export const updateReturLine = (id, lineId, body) => api.post(`/returs/${id}/lines/${lineId}`, body);

export const deleteReturLine = (id, lineId) => api.delete(`/returs/${id}/lines/${lineId}`);

export const submitRetur = (id, body) => api.post(`/returs/${id}/submit`, body);

export const rejectRetur = (id, body) => api.post(`/returs/${id}/reject`, body);

export const lookupReturPo = (q) => api.get("/returs/lookups/po", { params: { q } });

export const lookupReturPlu = (noPo, q) => api.get("/returs/lookups/plu", { params: { noPo, q } });

export const getArticleMeta = () => api.get("/articles/meta");
export const listArticles = (params, config = {}) => api.get("/articles", { params, ...config });
export const getArticle = (id) => api.get(`/articles/${id}`);
export const createArticle = (body) => api.post("/articles", body);
export const updateArticle = (id, body) => api.post(`/articles/${id}`, body);
export const uploadArticlePhoto = (id, formData) => api.post(`/articles/${id}/photo`, formData, formConfig);
export const submitArticle = (id, body) => api.post(`/articles/${id}/submit`, body);
export const rejectArticle = (id, body) => api.post(`/articles/${id}/reject`, body);
export const cancelArticle = (id, body) => api.post(`/articles/${id}/cancel`, body);
export const holdArticle = (id, body) => api.post(`/articles/${id}/hold`, body);
export const lookupArticleTraffics = () => api.get("/articles/lookups/traffics");
export const lookupArticleThemas = (trafficId) => api.get("/articles/lookups/themas", { params: { trafficId } });
export const lookupArticleDepts = (brandId) => api.get("/articles/lookups/depts", { params: { brandId } });
export const lookupArticleCombines = (kodeDept) => api.get("/articles/lookups/combines", { params: { kodeDept } });
export const lookupArticleStyles = (kodeCombine) => api.get("/articles/lookups/styles", { params: { kodeCombine } });
export const lookupArticleSizes = () => api.get("/articles/lookups/sizes");
export const lookupArticleMaterials = () => api.get("/articles/lookups/materials");
export const lookupArticleTaglines = (brandId) => api.get("/articles/lookups/taglines", { params: { brandId } });
export const lookupArticleSuppliers = () => api.get("/articles/lookups/suppliers");
export const lookupArticleSupplierArticles = () => api.get("/articles/lookups/supplier-articles");

export const getCrvWorksheetMeta = () => api.get("/crv-worksheets/meta");
export const listCrvWorksheets = (params, config = {}) => api.get("/crv-worksheets", { params, ...config });
export const getCrvWorksheet = (id) => api.get(`/crv-worksheets/${id}`);
export const createCrvWorksheet = (body) => api.post("/crv-worksheets", body);
export const updateCrvWorksheet = (id, body) => api.post(`/crv-worksheets/${id}`, body);
export const uploadCrvWorksheetFile = (id, formData, onProgress) =>
  api.post(`/crv-worksheets/${id}/files`, formData, {
    ...formConfig,
    onUploadProgress: onProgress
      ? (e) => onProgress(e.total ? Math.round((e.loaded * 100) / e.total) : 0)
      : undefined,
  });
export const getCrvWorksheetPdf = (id, fileId = null) =>
  api.get(`/crv-worksheets/${id}/pdf`, {
    responseType: "blob",
    params: { ...(fileId ? { file: fileId } : {}), _: Date.now() },
  });
export const uploadCrvWorksheetPhoto = (id, formData) => api.post(`/crv-worksheets/${id}/photos`, formData, formConfig);
export const deleteCrvWorksheetPhoto = (id, photoId) => api.delete(`/crv-worksheets/${id}/photos/${photoId}`);
export const getCrvWorksheetFileLink = (id, fileId) => api.get(`/crv-worksheets/${id}/files/${fileId}`);
export const submitCrvWorksheet = (id, body = {}) => api.post(`/crv-worksheets/${id}/submit`, body);
export const approveCrvWorksheet = (id, body = {}) => api.post(`/crv-worksheets/${id}/approve`, body);
export const rejectCrvWorksheet = (id, body = {}) => api.post(`/crv-worksheets/${id}/reject`, body);
export const cancelCrvWorksheet = (id, body = {}) => api.post(`/crv-worksheets/${id}/cancel`, body);
export const getWorksheetMeta = () => api.get("/worksheets/meta");
export const listWorksheets = (params) => api.get("/worksheets", { params });
export const getWorksheet = (id) => api.get(`/worksheets/${id}`);
export const createWorksheet = (body) => api.post("/worksheets", body);
export const updateWorksheet = (id, body) => api.post(`/worksheets/${id}`, body);
export const submitWorksheetSourcing = (id, body) => api.post(`/worksheets/${id}/submit-sourcing`, body);
export const koreksiWorksheet = (id, body = {}) => api.post(`/worksheets/${id}/koreksi`, body);
export const cancelWorksheet = (id, body) => api.post(`/worksheets/${id}/cancel`, body);
export const closeWorksheet = (id, body) => api.post(`/worksheets/${id}/close`, body);
export const listWorksheetSamples = (id) => api.get(`/worksheets/${id}/samples`);
export const createWorksheetSample = (id, body) => api.post(`/worksheets/${id}/samples`, body);
export const updateWorksheetSample = (id, sampleId, body) => api.post(`/worksheets/${id}/samples/${sampleId}`, body);
export const getWorksheetFoto = (id) => api.get(`/worksheets/${id}/foto`, { responseType: "blob" });
export const uploadWorksheetFoto = (id, formData) => api.post(`/worksheets/${id}/foto`, formData, formConfig);
export const uploadWorksheetFile = (id, formData) => api.post(`/worksheets/${id}/files`, formData, formConfig);
export const downloadWorksheetFile = (id, fileId) =>
  api.get(`/worksheets/${id}/files/${fileId}`, { responseType: "blob" });
export const deleteWorksheetFile = (id, fileId) => api.delete(`/worksheets/${id}/files/${fileId}`);
export const createWorksheetLog = (id, body) => api.post(`/worksheets/${id}/logs`, body);
export const createWorksheetSampleProcess = (id, body) => api.post(`/worksheets/${id}/sample-processes`, body);
export const updateWorksheetSampleProcess = (id, processId, body) =>
  api.post(`/worksheets/${id}/sample-processes/${processId}`, body);
export const lookupWorksheetDepts = (brandId) => api.get("/worksheets/lookups/depts", { params: { brandId } });
export const lookupWorksheetThemas = (trafficId) => api.get("/worksheets/lookups/themas", { params: { trafficId } });
export const lookupWorksheetTraffics = () => api.get("/worksheets/lookups/traffics");
export const lookupWorksheetStyles = () => api.get("/worksheets/lookups/styles");

export const getQmdFinalMeta = () => api.get("/qmd-finals/meta");
export const listQmdFinals = (params) => api.get("/qmd-finals", { params });
export const getQmdFinal = (id) => api.get(`/qmd-finals/${id}`);
export const createQmdFinal = (body) => api.post("/qmd-finals", body);
export const updateQmdFinal = (id, body) => api.post(`/qmd-finals/${id}`, body);
export const closeQmdFinal = (id, body = {}) => api.post(`/qmd-finals/${id}/close`, body);
export const lookupQmdClosedWorksheets = (brandId) =>
  api.get("/qmd-finals/lookups/closed-worksheets", { params: { brandId } });

export const getInventoryMeta = () => api.get("/inventory/meta");
export const listInventory = (params) => api.get("/inventory", { params });
export const getInventory = (key) => api.get(`/inventory/${encodeURIComponent(key)}`);

export const getMutasiMeta = () => api.get("/mutasis/meta");
export const listMutasis = (params) => api.get("/mutasis", { params });
export const getMutasi = (id) => api.get(`/mutasis/${id}`);
export const createMutasi = (body) => api.post("/mutasis", body);
export const createMutasiLine = (id, body) => api.post(`/mutasis/${id}/lines`, body);
export const updateMutasiLine = (id, lineId, body) => api.post(`/mutasis/${id}/lines/${lineId}`, body);
export const deleteMutasiLine = (id, lineId) => api.delete(`/mutasis/${id}/lines/${lineId}`);
export const submitMutasi = (id, body = {}) => api.post(`/mutasis/${id}/submit`, body);
export const rejectMutasi = (id, body = {}) => api.post(`/mutasis/${id}/reject`, body);
export const lookupMutasiArticles = (q) => api.get("/mutasis/lookups/articles", { params: { q } });
export const lookupMutasiCabangs = (q) => api.get("/mutasis/lookups/cabangs", { params: { q } });
export const lookupMutasiDivisis = (q) => api.get("/mutasis/lookups/divisis", { params: { q } });
export const lookupMutasiPlu = (params) => api.get("/mutasis/lookups/plu", { params });

export const getFakturBahanMeta = () => api.get("/faktur-bahans/meta");
export const listFakturBahans = (params) => api.get("/faktur-bahans", { params });
export const getFakturBahan = (id) => api.get(`/faktur-bahans/${id}`);
export const createFakturBahan = (body) => api.post("/faktur-bahans", body);
export const updateFakturBahan = (id, body) => api.post(`/faktur-bahans/${id}`, body);
export const createFakturBahanLine = (id, body) => api.post(`/faktur-bahans/${id}/lines`, body);
export const updateFakturBahanLine = (id, lineId, body) => api.post(`/faktur-bahans/${id}/lines/${lineId}`, body);
export const deleteFakturBahanLine = (id, lineId) => api.delete(`/faktur-bahans/${id}/lines/${lineId}`);
export const submitFakturBahan = (id, body = {}) => api.post(`/faktur-bahans/${id}/submit`, body);
export const lookupFakturBahanPlu = (q) => api.get("/faktur-bahans/lookups/plu", { params: { q } });

export const getFobPoMeta = () => api.get("/fob-pos/meta");
export const listFobPos = (params) => api.get("/fob-pos", { params });
export const getFobPo = (id) => api.get(`/fob-pos/${id}`);
export const createFobPo = (body) => api.post("/fob-pos", body);
export const updateFobPo = (id, body) => api.post(`/fob-pos/${id}`, body);
export const createFobPoLine = (id, body) => api.post(`/fob-pos/${id}/lines`, body);
export const updateFobPoLine = (id, lineId, body) => api.post(`/fob-pos/${id}/lines/${lineId}`, body);
export const deleteFobPoLine = (id, lineId) => api.delete(`/fob-pos/${id}/lines/${lineId}`);
export const submitFobPo = (id, body = {}) => api.post(`/fob-pos/${id}/submit`, body);
export const koreksiFobPo = (id, body = {}) => api.post(`/fob-pos/${id}/koreksi`, body);
export const lookupFobPoArticles = (q) => api.get("/fob-pos/lookups/articles", { params: { q } });

// User management
export const getScmPermissionMeta = () => api.get("/scm-permissions/meta");
export const listScmPermissions = (params) => api.get("/scm-permissions", { params });
export const getScmPermission = (id) => api.get(`/scm-permissions/${id}`);
export const createScmPermission = (body) => api.post("/scm-permissions", body);
export const updateScmPermission = (id, body) => api.post(`/scm-permissions/${id}`, body);
export const deleteScmPermission = (id) => api.delete(`/scm-permissions/${id}`);

export const getScmRoleMeta = () => api.get("/scm-roles/meta");
export const listScmRoles = (params) => api.get("/scm-roles", { params });
export const getScmRole = (id) => api.get(`/scm-roles/${id}`);
export const createScmRole = (body) => api.post("/scm-roles", body);
export const updateScmRole = (id, body) => api.post(`/scm-roles/${id}`, body);
export const deleteScmRole = (id) => api.delete(`/scm-roles/${id}`);

export const getScmUserMeta = () => api.get("/scm-users/meta");
export const listScmUsers = (params) => api.get("/scm-users", { params });
export const getScmUser = (id) => api.get(`/scm-users/${id}`);
export const createScmUser = (body) => api.post("/scm-users", body);
export const updateScmUser = (id, body) => api.post(`/scm-users/${id}`, body);
export const deleteScmUser = (id) => api.delete(`/scm-users/${id}`);
export const setScmUserMustChangePassword = (id, body) => api.post(`/scm-users/${id}/must-change-password`, body);
export const syncScmUserRbac = (id, body = {}) => api.post(`/scm-users/${id}/sync-rbac`, body);

export const getScmWorkflowMeta = () => api.get("/scm-workflow/meta");
export const listScmWorkflowObjects = () => api.get("/scm-workflow/objects");
export const listScmWorkflowStatuses = (objectId) => api.get(`/scm-workflow/objects/${objectId}/statuses`);
export const listScmWorkflowTransitions = (objectId) => api.get(`/scm-workflow/objects/${objectId}/transitions`);
export const getScmWorkflowStatus = (id) => api.get(`/scm-workflow/statuses/${id}`);
export const updateScmWorkflowStatus = (id, body) => api.post(`/scm-workflow/statuses/${id}`, body);
