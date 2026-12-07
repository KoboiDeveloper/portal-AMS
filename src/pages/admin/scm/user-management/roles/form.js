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
  createScmRole,
  getScmRole,
  getScmRoleMeta,
  updateScmRole,
} from "../../../../../services/scm/scm.service";
import "../../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const ScmRoleFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [permissionIds, setPermissionIds] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getScmRoleMeta(), isEdit ? getScmRole(id) : Promise.resolve(null)])
      .then(([metaBody, roleBody]) => {
        if (!active) return;
        setPermissions(Array.isArray(metaBody?.data?.permissions) ? metaBody.data.permissions : []);
        if (isEdit) {
          const row = roleBody?.data;
          if (!row) {
            setError({ message: "Role tidak ditemukan." });
            return;
          }
          setTitle(row.title || "");
          setPermissionIds(Array.isArray(row.permissionIds) ? row.permissionIds.map(Number) : []);
        }
      })
      .catch((err) => {
        if (active) setError(err || { message: "Role gagal dimuat." });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const togglePermission = (permId) => {
    setPermissionIds((prev) => (prev.includes(permId) ? prev.filter((x) => x !== permId) : [...prev, permId]));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim()) {
      setError({ errors: { title: ["Nama role wajib."] } });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const body = { title: title.trim(), permissionIds };
      if (isEdit) {
        await updateScmRole(id, body);
        navigate(appPath(`/admin/scm/user-management/roles/${id}`), { replace: true });
      } else {
        const res = await createScmRole(body);
        navigate(appPath(`/admin/scm/user-management/roles/${res?.data?.id || ""}`), { replace: true });
      }
    } catch (err) {
      setError(err || { message: "Role gagal disimpan." });
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isEdit ? "Ubah Role" : "Tambah Role";
  const listPath = appPath("/admin/scm/user-management/roles");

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
                <p className="mb-0">Isi nama role dan centang permission yang diizinkan.</p>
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
                          required
                        />
                        {fieldMessage(error, "title") ? <span className="invalid">{fieldMessage(error, "title")}</span> : null}
                      </div>
                    </Col>
                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Permissions</label>
                        {fieldMessage(error, "permissionIds") ? (
                          <span className="invalid d-block mb-2">{fieldMessage(error, "permissionIds")}</span>
                        ) : null}
                        <div className="border rounded p-3" style={{ maxHeight: 360, overflowY: "auto" }}>
                          {permissions.length === 0 ? (
                            <span className="text-soft">Belum ada permission.</span>
                          ) : (
                            <Row className="g-2">
                              {permissions.map((perm) => (
                                <Col md="6" lg="4" key={perm.id}>
                                  <div className="custom-control custom-checkbox">
                                    <input
                                      type="checkbox"
                                      className="custom-control-input"
                                      id={`perm-${perm.id}`}
                                      checked={permissionIds.includes(Number(perm.id))}
                                      onChange={() => togglePermission(Number(perm.id))}
                                    />
                                    <label className="custom-control-label" htmlFor={`perm-${perm.id}`}>
                                      {perm.title}
                                    </label>
                                  </div>
                                </Col>
                              ))}
                            </Row>
                          )}
                        </div>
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

export default ScmRoleFormPage;
