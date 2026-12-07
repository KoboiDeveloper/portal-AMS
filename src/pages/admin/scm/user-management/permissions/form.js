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
  createScmPermission,
  getScmPermission,
  updateScmPermission,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const ScmPermissionFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    setLoading(true);
    getScmPermission(id)
      .then((body) => {
        if (!active) return;
        const row = body?.data;
        if (!row) {
          setError({ message: "Permission tidak ditemukan." });
          return;
        }
        setTitle(row.title || "");
      })
      .catch((err) => {
        if (active) setError(err || { message: "Permission gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim()) {
      setError({ errors: { title: ["Title permission wajib."] } });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body = { title: title.trim() };
      if (isEdit) {
        await updateScmPermission(id, body);
      } else {
        await createScmPermission(body);
      }
      navigate(appPath("/admin/scm/user-management/permissions"), { replace: true });
    } catch (err) {
      setError(err || { message: "Permission gagal disimpan." });
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isEdit ? "Ubah Permission" : "Tambah Permission";
  const listPath = appPath("/admin/scm/user-management/permissions");

  return (
    <>
      <Head title={pageTitle} />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                {pageTitle}
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Permission hanya punya title unik.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <Link className="btn btn-outline-light bg-white" to={listPath}>
                <Icon name="arrow-left" />
                <span>Daftar</span>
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
                  <Row className="g-3">
                    <Col md="8">
                      <div className="form-group">
                        <label className="form-label">Title *</label>
                        <input
                          className={`form-control${fieldMessage(error, "title") ? " error" : ""}`}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="contoh: user_access"
                          required
                        />
                        {fieldMessage(error, "title") ? <span className="invalid">{fieldMessage(error, "title")}</span> : null}
                      </div>
                    </Col>
                  </Row>
                  <div className="mt-3">
                    <Button color="primary" type="submit" disabled={saving}>
                      {saving ? "Menyimpan..." : "Simpan"}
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

export default ScmPermissionFormPage;
