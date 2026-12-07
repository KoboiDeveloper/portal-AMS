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
import { createBrand, getBrand, getBrandLogo, updateBrand } from "../../../../../services/scm/scm.service";

const emptyForm = {
  kode: "",
  nama: "",
  deskripsi: "",
  aktif: true,
};

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const ScmBrandFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [audit, setAudit] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isEdit) return undefined;
    let objectUrl = "";
    let active = true;
    getBrand(id)
      .then((body) => {
        const row = body?.data;
        if (!active || !row) return;
        setForm({
          kode: row.kode || "",
          nama: row.nama || "",
          deskripsi: row.deskripsi || "",
          aktif: !!row.aktif,
        });
        setAudit(row);
        if (row.hasLogo) {
          return getBrandLogo(id).then((blob) => {
            if (!active || !(blob instanceof Blob) || blob.size === 0) return;
            objectUrl = URL.createObjectURL(blob);
            setPreview(objectUrl);
          });
        }
        return null;
      })
      .catch((err) => {
        if (active) setError(err || { message: "Brand gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, isEdit]);

  const onFile = (event) => {
    const next = event.target.files?.[0] || null;
    setFile(next);
    if (!next) return;
    const reader = new FileReader();
    reader.onload = () => setPreview(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(next);
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const body = new FormData();
    body.append("kode", form.kode.trim().toUpperCase());
    body.append("nama", form.nama.trim());
    body.append("deskripsi", form.deskripsi.trim());
    body.append("aktif", form.aktif ? "1" : "0");
    if (file) body.append("logo", file);
    try {
      if (isEdit) await updateBrand(id, body);
      else await createBrand(body);
      navigate(appPath("/admin/scm/master/brands"));
    } catch (err) {
      setError(err || { message: "Brand gagal disimpan." });
      setSaving(false);
    }
  };

  const title = isEdit ? "Ubah Brand" : "Tambah Brand";

  return (
    <>
      <Head title={title} />
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page>{title}</BlockTitle>
              <BlockDes className="text-soft">
                <p>Kode maksimal 2 karakter. Logo JPEG, PNG, atau BMP, maksimal 2 MB.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={appPath("/admin/scm/master/brands")}>
                <Icon name="arrow-left" />
                <span>Daftar Brand</span>
              </Link>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>
        <Block>
          {loading ? <p className="text-soft">Memuat brand...</p> : null}
          {!loading ? (
            <Row className="g-gs">
              <Col lg="8">
                <div className="card card-bordered">
                  <div className="card-inner">
                    <form onSubmit={onSubmit}>
                      {error?.message && !error?.errors ? <div className="alert alert-danger">{error.message}</div> : null}
                      <Row className="g-4">
                        <Col md="4">
                          <div className="form-group">
                            <label className="form-label" htmlFor="kode">
                              Kode Brand <span className="text-danger">*</span>
                            </label>
                            <div className="form-control-wrap">
                              <input
                                id="kode"
                                className="form-control"
                                maxLength={2}
                                value={form.kode}
                                onChange={(event) => setForm({ ...form, kode: event.target.value.toUpperCase() })}
                                placeholder="CT"
                                required
                              />
                            </div>
                            {fieldMessage(error, "kode") ? <span className="invalid">{fieldMessage(error, "kode")}</span> : null}
                          </div>
                        </Col>
                        <Col md="8">
                          <div className="form-group">
                            <label className="form-label" htmlFor="nama">
                              Nama Brand <span className="text-danger">*</span>
                            </label>
                            <div className="form-control-wrap">
                              <input
                                id="nama"
                                className="form-control"
                                maxLength={100}
                                value={form.nama}
                                onChange={(event) => setForm({ ...form, nama: event.target.value })}
                                placeholder="Nama merek"
                                required
                              />
                            </div>
                            {fieldMessage(error, "nama") ? <span className="invalid">{fieldMessage(error, "nama")}</span> : null}
                          </div>
                        </Col>
                        <Col xs="12">
                          <div className="form-group">
                            <label className="form-label" htmlFor="deskripsi">
                              Deskripsi <span className="text-danger">*</span>
                            </label>
                            <div className="form-control-wrap">
                              <textarea
                                id="deskripsi"
                                className="form-control"
                                rows={4}
                                value={form.deskripsi}
                                onChange={(event) => setForm({ ...form, deskripsi: event.target.value })}
                                placeholder="Keterangan singkat merek"
                                required
                              />
                            </div>
                            {fieldMessage(error, "deskripsi") ? (
                              <span className="invalid">{fieldMessage(error, "deskripsi")}</span>
                            ) : null}
                          </div>
                        </Col>
                        <Col md="7">
                          <div className="form-group">
                            <label className="form-label" htmlFor="logo">
                              Logo {isEdit ? null : <span className="text-danger">*</span>}
                            </label>
                            <div className="form-control-wrap">
                              <input
                                id="logo"
                                className="form-control"
                                type="file"
                                accept="image/jpeg,image/png,image/bmp"
                                onChange={onFile}
                                required={!isEdit}
                              />
                            </div>
                            <div className="form-note">Kosongkan saat ubah jika logo tidak diganti.</div>
                            {fieldMessage(error, "logo") ? <span className="invalid">{fieldMessage(error, "logo")}</span> : null}
                          </div>
                        </Col>
                        <Col md="5">
                          <div className="form-group">
                            <label className="form-label">Pratinjau</label>
                            <div className="user-card">
                              <div className="user-avatar lg sq bg-lighter">
                                {preview ? (
                                  <img src={preview} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                                ) : (
                                  <Icon name="img" style={{ color: "#6576ff" }} />
                                )}
                              </div>
                              <div className="user-info">
                                <span className="tb-lead">{form.nama || "Nama brand"}</span>
                                <span>{form.kode || "Kode"}</span>
                              </div>
                            </div>
                          </div>
                        </Col>
                        <Col xs="12">
                          <div className="form-group">
                            <div className="custom-control custom-switch">
                              <input
                                id="aktif"
                                className="custom-control-input"
                                type="checkbox"
                                checked={form.aktif}
                                onChange={(event) => setForm({ ...form, aktif: event.target.checked })}
                              />
                              <label className="custom-control-label" htmlFor="aktif">
                                Brand aktif
                              </label>
                            </div>
                          </div>
                        </Col>
                      </Row>
                      <div className="form-group mt-2">
                        <Button color="primary" type="submit" disabled={saving}>
                          {saving ? "Menyimpan..." : "Simpan"}
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              </Col>
              {isEdit ? (
                <Col lg="4">
                  <div className="card card-bordered">
                    <div className="card-inner">
                      <h6 className="title mb-3">Informasi</h6>
                      <div className="nk-data data-list">
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Created At</span>
                            <span className="data-value">{audit?.createdAt || "—"}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Created By</span>
                            <span className="data-value">{audit?.createdBy || "—"}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Updated At</span>
                            <span className="data-value">{audit?.updatedAt || "—"}</span>
                          </div>
                        </div>
                        <div className="data-item">
                          <div className="data-col">
                            <span className="data-label">Updated By</span>
                            <span className="data-value">{audit?.updatedBy || "—"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Col>
              ) : null}
            </Row>
          ) : null}
        </Block>
      </Content>
    </>
  );
};

export default ScmBrandFormPage;
