import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Col, Row } from "reactstrap";
import Head from "../../../../../layout/head/Head";
import Content from "../../../../../layout/content/Content";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  Icon,
} from "../../../../../components/Component";
import { appPath } from "../../../../../lib/paths";
import {
  createArticle,
  getArticle,
  getArticleMeta,
  lookupArticleCombines,
  lookupArticleDepts,
  lookupArticleMaterials,
  lookupArticleSizes,
  lookupArticleStyles,
  lookupArticleSupplierArticles,
  lookupArticleSuppliers,
  lookupArticleTaglines,
  lookupArticleThemas,
  lookupArticleTraffics,
  updateArticle,
  uploadArticlePhoto,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const emptyCreate = {
  brandId: "",
  designer: "",
  grafis: "",
  sourceId: "",
  sectionId: "",
};

const emptyEdit = {
  designer: "",
  grafis: "",
  theme: "",
  description: "",
  notes: "",
  productName: "",
  qtyOrder: "",
  difficulty: "",
  estHpp: "",
  estHargaJual: "",
  trafficId: "",
  kodeDept: "",
  kodeCombine: "",
  styleId: "",
  materialId: "",
  size: "",
  ratio: "",
  consumption: "",
  taglineBrand: "",
  tglInStore: "",
  textileSupplier: "",
  combo: "",
  supplierId: "",
  supplierArticleId: "",
};

const withCurrent = (list, value, label) => {
  if (value === "" || value == null) return list;
  if (list.some((item) => String(item.value) === String(value))) return list;
  return [{ value, label: label || String(value) }, ...list];
};

const inStoreChoices = (current) => {
  const out = [];
  const now = new Date();
  for (let i = 0; i < 24; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
    out.push(date.toLocaleDateString("en-US", { month: "long", year: "numeric" }));
  }
  if (current && !out.includes(current)) out.unshift(current);
  return out;
};

const ScmArticleFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [article, setArticle] = useState(null);
  const [form, setForm] = useState(isEdit ? emptyEdit : emptyCreate);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState(null);
  const [traffics, setTraffics] = useState([]);
  const [themas, setThemas] = useState([]);
  const [depts, setDepts] = useState([]);
  const [combines, setCombines] = useState([]);
  const [styles, setStyles] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [taglines, setTaglines] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierArticles, setSupplierArticles] = useState([]);

  useEffect(() => {
    getArticleMeta()
      .then((body) => setMeta(body?.data || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    getArticle(id)
      .then((body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "Article tidak ditemukan." });
          return;
        }
        if (!row.canEdit) {
          navigate(appPath(`/admin/scm/transaction/articles/${row.id}`), { replace: true });
          return;
        }
        setArticle(row);
        setForm({
          designer: row.designer || "",
          grafis: row.grafis || "",
          theme: row.theme || "",
          description: row.description || "",
          notes: row.notes || "",
          productName: row.productName || "",
          qtyOrder: row.qtyOrder != null ? String(row.qtyOrder) : "",
          difficulty: row.difficulty || "",
          estHpp: row.estHpp != null ? String(row.estHpp) : "",
          estHargaJual: row.estHargaJual != null ? String(row.estHargaJual) : "",
          trafficId: row.trafficId != null ? String(row.trafficId) : "",
          kodeDept: row.kodeDept || "",
          kodeCombine: row.kodeCombine || "",
          styleId: row.styleId != null ? String(row.styleId) : "",
          materialId: row.materialId != null ? String(row.materialId) : "",
          size: row.size || "",
          ratio: row.ratio || "",
          consumption: row.consumption != null ? String(row.consumption) : "",
          taglineBrand: row.taglineBrand || "",
          tglInStore: row.tglInStore || "",
          textileSupplier: row.textileSupplier || "",
          combo: row.combo || "",
          supplierId: row.supplierId != null ? String(row.supplierId) : "",
          supplierArticleId: row.supplierArticleId != null ? String(row.supplierArticleId) : "",
        });
      })
      .catch((err) => {
        if (active) setError(err || { message: "Article gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate]);

  useEffect(() => {
    if (!isEdit) return undefined;
    lookupArticleTraffics().then((body) => setTraffics(body?.data || [])).catch(() => {});
    lookupArticleSizes().then((body) => setSizes(body?.data || [])).catch(() => {});
    lookupArticleMaterials().then((body) => setMaterials(body?.data || [])).catch(() => {});
    lookupArticleSuppliers().then((body) => setSuppliers(body?.data || [])).catch(() => {});
    lookupArticleSupplierArticles().then((body) => setSupplierArticles(body?.data || [])).catch(() => {});
    return undefined;
  }, [isEdit]);

  useEffect(() => {
    if (!article?.brandId) return undefined;
    lookupArticleDepts(article.brandId).then((body) => setDepts(body?.data || [])).catch(() => {});
    lookupArticleTaglines(article.brandId).then((body) => setTaglines(body?.data || [])).catch(() => {});
    return undefined;
  }, [article?.brandId]);

  useEffect(() => {
    if (!form.trafficId) {
      setThemas([]);
      return undefined;
    }
    lookupArticleThemas(form.trafficId).then((body) => setThemas(body?.data || [])).catch(() => setThemas([]));
    return undefined;
  }, [form.trafficId]);

  useEffect(() => {
    if (!form.kodeDept) {
      setCombines([]);
      return undefined;
    }
    lookupArticleCombines(form.kodeDept).then((body) => setCombines(body?.data || [])).catch(() => setCombines([]));
    return undefined;
  }, [form.kodeDept]);

  useEffect(() => {
    if (!form.kodeCombine) {
      setStyles([]);
      return undefined;
    }
    lookupArticleStyles(form.kodeCombine).then((body) => setStyles(body?.data || [])).catch(() => setStyles([]));
    return undefined;
  }, [form.kodeCombine]);

  const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const editable = new Set(article?.editableFields || []);
  const fieldOn = (name) => editable.has(name);

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (!isEdit) {
        const payload = {
          brandId: Number(form.brandId),
          designer: form.designer.trim(),
          grafis: form.grafis.trim(),
          sourceId: Number(form.sourceId),
          sectionId: Number(form.sectionId),
        };
        const res = await createArticle(payload);
        navigate(appPath(`/admin/scm/transaction/articles/${res?.data?.id}`), {
          replace: true,
          state: { flash: "Article berhasil dibuat." },
        });
        return;
      }
      const payload = {
        designer: form.designer.trim() || null,
        grafis: form.grafis.trim() || null,
        theme: form.theme.trim() || null,
        description: form.description.trim() || null,
        notes: form.notes.trim() || null,
        productName: form.productName.trim() || null,
        qtyOrder: form.qtyOrder !== "" ? Number(form.qtyOrder) : null,
        difficulty: form.difficulty.trim() || null,
        estHpp: form.estHpp !== "" ? Number(form.estHpp) : null,
        estHargaJual: form.estHargaJual !== "" ? Number(form.estHargaJual) : null,
        trafficId: form.trafficId !== "" ? Number(form.trafficId) : null,
        kodeDept: form.kodeDept.trim() || null,
        kodeCombine: form.kodeCombine.trim() || null,
        styleId: form.styleId !== "" ? Number(form.styleId) : null,
        materialId: form.materialId !== "" ? Number(form.materialId) : null,
        size: form.size.trim() || null,
        ratio: form.ratio.trim() || null,
        consumption: form.consumption !== "" ? Number(form.consumption) : null,
        taglineBrand: form.taglineBrand.trim() || null,
        tglInStore: form.tglInStore.trim() || null,
        textileSupplier: form.textileSupplier.trim() || null,
        combo: form.combo.trim() || null,
        supplierId: form.supplierId !== "" ? Number(form.supplierId) : null,
        supplierArticleId: form.supplierArticleId !== "" ? Number(form.supplierArticleId) : null,
      };
      const res = await updateArticle(id, payload);
      navigate(appPath(`/admin/scm/transaction/articles/${id}`), {
        replace: true,
        state: { flash: res?.message || "Article berhasil diubah." },
      });
    } catch (err) {
      setError(err || { message: "Article gagal disimpan." });
      setSaving(false);
    }
  };

  const onPhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    setUploadingPhoto(true);
    setError(null);
    try {
      const res = await uploadArticlePhoto(id, body);
      if (res?.data) setArticle(res.data);
    } catch (err) {
      setError(err || { message: "Foto gagal diunggah." });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const title = isEdit ? `Ubah Article${article?.noArticle ? ` ${article.noArticle}` : ""}` : "Tambah Article";
  const listPath = appPath("/admin/scm/transaction/articles");
  const brandList = meta?.brandList || [];
  const sourceList = meta?.sourceList || [];
  const sectionList = meta?.sectionList || [];

  return (
    <>
      <Head title={title} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {title}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">
                  {isEdit
                    ? "Lengkapi data yang dipakai submit. Field yang tidak aktif mengikuti status article."
                    : "Buat article baru — brand, designer, grafis, source, section wajib."}
                </p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={isEdit ? appPath(`/admin/scm/transaction/articles/${id}`) : listPath}>
                <Icon name="arrow-left" />
                <span>{isEdit ? "Detail" : "Daftar"}</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          {loading ? <p className="text-soft">Memuat data...</p> : null}
          {!loading ? (
            <div className="card card-bordered">
              <div className="card-inner">
                {error?.message && !error?.errors ? <div className="alert alert-danger py-2">{error.message}</div> : null}
                <form onSubmit={onSubmit}>
                  {!isEdit ? (
                    <Row className="g-3">
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Brand *</label>
                          <select
                            className={`form-control${fieldMessage(error, "brandId") ? " error" : ""}`}
                            value={form.brandId}
                            onChange={(e) => setField("brandId", e.target.value)}
                            required
                          >
                            <option value="">Pilih brand</option>
                            {brandList.map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                          {fieldMessage(error, "brandId") ? <span className="invalid">{fieldMessage(error, "brandId")}</span> : null}
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Source *</label>
                          <select
                            className={`form-control${fieldMessage(error, "sourceId") ? " error" : ""}`}
                            value={form.sourceId}
                            onChange={(e) => setField("sourceId", e.target.value)}
                            required
                          >
                            <option value="">Pilih source</option>
                            {sourceList.map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                          {fieldMessage(error, "sourceId") ? <span className="invalid">{fieldMessage(error, "sourceId")}</span> : null}
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Section *</label>
                          <select
                            className={`form-control${fieldMessage(error, "sectionId") ? " error" : ""}`}
                            value={form.sectionId}
                            onChange={(e) => setField("sectionId", e.target.value)}
                            required
                          >
                            <option value="">Pilih section</option>
                            {sectionList.map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                          {fieldMessage(error, "sectionId") ? <span className="invalid">{fieldMessage(error, "sectionId")}</span> : null}
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Designer *</label>
                          <input
                            className={`form-control${fieldMessage(error, "designer") ? " error" : ""}`}
                            value={form.designer}
                            onChange={(e) => setField("designer", e.target.value)}
                            required
                            maxLength={100}
                          />
                          {fieldMessage(error, "designer") ? <span className="invalid">{fieldMessage(error, "designer")}</span> : null}
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Grafis *</label>
                          <input
                            className={`form-control${fieldMessage(error, "grafis") ? " error" : ""}`}
                            value={form.grafis}
                            onChange={(e) => setField("grafis", e.target.value)}
                            required
                            maxLength={100}
                          />
                          {fieldMessage(error, "grafis") ? <span className="invalid">{fieldMessage(error, "grafis")}</span> : null}
                        </div>
                      </Col>
                    </Row>
                  ) : (
                    <Row className="g-3">
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">No Article</label>
                          <input className="form-control" value={article?.noArticle || ""} readOnly disabled />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Status</label>
                          <input className="form-control" value={article?.statusName || ""} readOnly disabled />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Brand</label>
                          <input
                            className="form-control"
                            value={
                              article?.brandKode
                                ? `${article.brandKode}${article.brandName ? ` — ${article.brandName}` : ""}`
                                : article?.brandName || ""
                            }
                            readOnly
                            disabled
                          />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Designer</label>
                          <input
                            className={`form-control${fieldMessage(error, "designer") ? " error" : ""}`}
                            value={form.designer}
                            disabled={!fieldOn("designer")}
                            onChange={(e) => setField("designer", e.target.value)}
                            maxLength={100}
                          />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Grafis</label>
                          <input
                            className={`form-control${fieldMessage(error, "grafis") ? " error" : ""}`}
                            value={form.grafis}
                            disabled={!fieldOn("grafis")}
                            onChange={(e) => setField("grafis", e.target.value)}
                            maxLength={100}
                          />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Kategori Produk</label>
                          <select
                            className="form-control"
                            value={form.trafficId}
                            disabled={!fieldOn("trafficId")}
                            onChange={(e) => {
                              const next = e.target.value;
                              setForm((prev) => ({ ...prev, trafficId: next, theme: "" }));
                            }}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(traffics, form.trafficId, article?.trafficName).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Thema</label>
                          <select
                            className="form-control"
                            value={form.theme}
                            disabled={!fieldOn("theme")}
                            onChange={(e) => setField("theme", e.target.value)}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(themas, form.theme, form.theme).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Tagline</label>
                          <select
                            className="form-control"
                            value={form.taglineBrand}
                            disabled={!fieldOn("taglineBrand")}
                            onChange={(e) => setField("taglineBrand", e.target.value)}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(taglines, form.taglineBrand, form.taglineBrand).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">In Store</label>
                          <select
                            className="form-control"
                            value={form.tglInStore}
                            disabled={!fieldOn("tglInStore")}
                            onChange={(e) => setField("tglInStore", e.target.value)}
                          >
                            <option value="">Pilih bulan</option>
                            {inStoreChoices(form.tglInStore).map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                          <span className="form-note text-soft">Submit awal menolak in store di bawah 120 hari kerja.</span>
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Product Name</label>
                          <input
                            className="form-control"
                            value={form.productName}
                            disabled={!fieldOn("productName")}
                            onChange={(e) => setField("productName", e.target.value)}
                            maxLength={200}
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Qty Order</label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            className="form-control"
                            value={form.qtyOrder}
                            disabled={!fieldOn("qtyOrder")}
                            onChange={(e) => setField("qtyOrder", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Est. HPP</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-control"
                            value={form.estHpp}
                            disabled={!fieldOn("estHpp")}
                            onChange={(e) => setField("estHpp", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Est. Harga Jual</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-control"
                            value={form.estHargaJual}
                            disabled={!fieldOn("estHargaJual")}
                            onChange={(e) => setField("estHargaJual", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Difficulty</label>
                          <input
                            className="form-control"
                            value={form.difficulty}
                            disabled={!fieldOn("difficulty")}
                            onChange={(e) => setField("difficulty", e.target.value)}
                            maxLength={10}
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Departement</label>
                          <select
                            className="form-control"
                            value={form.kodeDept}
                            disabled={!fieldOn("kodeDept")}
                            onChange={(e) => {
                              setForm((prev) => ({ ...prev, kodeDept: e.target.value, kodeCombine: "", styleId: "" }));
                            }}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(depts, form.kodeDept, form.kodeDept).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Class</label>
                          <select
                            className="form-control"
                            value={form.kodeCombine}
                            disabled={!fieldOn("kodeCombine")}
                            onChange={(e) => {
                              setForm((prev) => ({ ...prev, kodeCombine: e.target.value, styleId: "" }));
                            }}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(combines, form.kodeCombine, form.kodeCombine).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Style</label>
                          <select
                            className="form-control"
                            value={form.styleId}
                            disabled={!fieldOn("styleId")}
                            onChange={(e) => setField("styleId", e.target.value)}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(styles, form.styleId, article?.styleName).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Size</label>
                          <select
                            className="form-control"
                            value={form.size}
                            disabled={!fieldOn("size")}
                            onChange={(e) => setField("size", e.target.value)}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(sizes, form.size, form.size).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Ratio</label>
                          <input
                            className="form-control"
                            value={form.ratio}
                            disabled={!fieldOn("ratio")}
                            onChange={(e) => setField("ratio", e.target.value)}
                            maxLength={50}
                            placeholder="1/1/1"
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Consumption</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            className="form-control"
                            value={form.consumption}
                            disabled={!fieldOn("consumption")}
                            onChange={(e) => setField("consumption", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Material</label>
                          <select
                            className="form-control"
                            value={form.materialId}
                            disabled={!fieldOn("materialId")}
                            onChange={(e) => setField("materialId", e.target.value)}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(materials, form.materialId, article?.materialName).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Textile Supplier</label>
                          <input
                            className="form-control"
                            value={form.textileSupplier}
                            disabled={!fieldOn("textileSupplier")}
                            onChange={(e) => setField("textileSupplier", e.target.value)}
                            maxLength={200}
                          />
                        </div>
                      </Col>
                      <Col md="4">
                        <div className="form-group">
                          <label className="form-label">Combo</label>
                          <input
                            className="form-control"
                            value={form.combo}
                            disabled={!fieldOn("combo")}
                            onChange={(e) => setField("combo", e.target.value)}
                            maxLength={200}
                          />
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Supplier</label>
                          <select
                            className="form-control"
                            value={form.supplierId}
                            disabled={!fieldOn("supplierId")}
                            onChange={(e) => setField("supplierId", e.target.value)}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(suppliers, form.supplierId, article?.supplierName).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="6">
                        <div className="form-group">
                          <label className="form-label">Supplier Article</label>
                          <select
                            className="form-control"
                            value={form.supplierArticleId}
                            disabled={!fieldOn("supplierArticleId")}
                            onChange={(e) => setField("supplierArticleId", e.target.value)}
                          >
                            <option value="">Pilih</option>
                            {withCurrent(supplierArticles, form.supplierArticleId, article?.supplierArticleName).map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Col>
                      <Col md="12">
                        <div className="form-group">
                          <label className="form-label">Foto depan</label>
                          {article?.imageUrl ? (
                            <div className="mb-2">
                              <img src={article.imageUrl} alt="Foto depan" style={{ maxHeight: 120, borderRadius: 4 }} />
                            </div>
                          ) : (
                            <p className="text-soft small mb-2">{article?.imageFront ? `Tersimpan: ${article.imageFront}` : "Belum ada foto. Wajib sebelum submit."}</p>
                          )}
                          {article?.canUploadPhoto ? (
                            <input className="form-control" type="file" accept="image/jpeg,image/png" disabled={uploadingPhoto} onChange={onPhoto} />
                          ) : null}
                          {uploadingPhoto ? <span className="text-soft small">Mengunggah foto...</span> : null}
                        </div>
                      </Col>
                      <Col md="12">
                        <div className="form-group">
                          <label className="form-label">Description</label>
                          <textarea
                            className="form-control"
                            rows={2}
                            value={form.description}
                            disabled={!fieldOn("description")}
                            onChange={(e) => setField("description", e.target.value)}
                          />
                        </div>
                      </Col>
                      <Col md="12">
                        <div className="form-group">
                          <label className="form-label">Notes</label>
                          <textarea
                            className="form-control"
                            rows={2}
                            value={form.notes}
                            disabled={!fieldOn("notes")}
                            onChange={(e) => setField("notes", e.target.value)}
                          />
                        </div>
                      </Col>
                    </Row>
                  )}
                  <div className="mt-3">
                    <Button color="primary" type="submit" disabled={saving}>
                      {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat Article"}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmArticleFormPage;
