import React, { useEffect, useState } from "react";
import { Col, Row } from "reactstrap";
import Head from "../../../../layout/head/Head";
import Content from "../../../../layout/content/Content";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
  Button,
  DataTable,
  DataTableBody,
  DataTableHead,
  DataTableItem,
  DataTableRow,
  Icon,
} from "../../../../components/Component";
import {
  getScmWorkflowMeta,
  listScmWorkflowObjects,
  listScmWorkflowStatuses,
  listScmWorkflowTransitions,
  updateScmWorkflowStatus,
} from "../../../../services/scm/scm.service";
import "../master/scm-master-list.css";

const fieldMessage = (error, name) => error?.errors?.[name]?.[0] || "";

const emptyEdit = {
  id: null,
  statusName: "",
  description: "",
  kodeGroup: "",
  mudah: "",
  sedang: "",
  sulit: "",
  repeat: "",
};

const ScmWorkflowMatrixPage = () => {
  const [meta, setMeta] = useState(null);
  const [objects, setObjects] = useState([]);
  const [objectId, setObjectId] = useState("");
  const [statuses, setStatuses] = useState([]);
  const [transitions, setTransitions] = useState([]);
  const [loadingObjects, setLoadingObjects] = useState(true);
  const [loadingMatrix, setLoadingMatrix] = useState(false);
  const [error, setError] = useState("");
  const [editForm, setEditForm] = useState(emptyEdit);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState(null);
  const [flash, setFlash] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingObjects(true);
    Promise.all([getScmWorkflowMeta(), listScmWorkflowObjects()])
      .then(([metaBody, objectsBody]) => {
        if (!active) return;
        setMeta(metaBody?.data || null);
        const rows = Array.isArray(objectsBody?.data) ? objectsBody.data : [];
        setObjects(rows);
        if (rows.length > 0) setObjectId(String(rows[0].id));
      })
      .catch((err) => {
        if (active) setError(err?.message || "Workflow gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoadingObjects(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!objectId) {
      setStatuses([]);
      setTransitions([]);
      return undefined;
    }
    let active = true;
    setLoadingMatrix(true);
    setError("");
    setFlash("");
    setEditForm(emptyEdit);
    setEditError(null);
    Promise.all([listScmWorkflowStatuses(objectId), listScmWorkflowTransitions(objectId)])
      .then(([statusBody, transitionBody]) => {
        if (!active) return;
        setStatuses(Array.isArray(statusBody?.data) ? statusBody.data : []);
        setTransitions(Array.isArray(transitionBody?.data) ? transitionBody.data : []);
      })
      .catch((err) => {
        if (!active) return;
        setStatuses([]);
        setTransitions([]);
        setError(err?.message || "Matrix status gagal dimuat.");
      })
      .finally(() => {
        if (active) setLoadingMatrix(false);
      });
    return () => {
      active = false;
    };
  }, [objectId]);

  const groups = meta?.groups || [];
  const selectedObject = objects.find((item) => String(item.id) === String(objectId));

  const openEdit = (row) => {
    setFlash("");
    setEditError(null);
    setEditForm({
      id: row.id,
      statusName: row.statusName || "",
      description: row.description || "",
      kodeGroup: row.kodeGroup || "",
      mudah: row.mudah != null ? String(row.mudah) : "",
      sedang: row.sedang != null ? String(row.sedang) : "",
      sulit: row.sulit != null ? String(row.sulit) : "",
      repeat: row.repeat != null ? String(row.repeat) : "",
    });
  };

  const onSaveStatus = async (event) => {
    event.preventDefault();
    if (!editForm.id) return;
    setSaving(true);
    setEditError(null);
    setFlash("");
    try {
      const body = {
        statusName: editForm.statusName.trim() || null,
        description: editForm.description.trim() || null,
        kodeGroup: editForm.kodeGroup || null,
        mudah: editForm.mudah !== "" ? Number(editForm.mudah) : null,
        sedang: editForm.sedang !== "" ? Number(editForm.sedang) : null,
        sulit: editForm.sulit !== "" ? Number(editForm.sulit) : null,
        repeat: editForm.repeat !== "" ? Number(editForm.repeat) : null,
      };
      const res = await updateScmWorkflowStatus(editForm.id, body);
      const updated = res?.data;
      if (updated) {
        setStatuses((prev) => prev.map((row) => (row.id === updated.id ? { ...row, ...updated } : row)));
        setFlash(res?.message || "Status diubah.");
        setEditForm(emptyEdit);
      }
    } catch (err) {
      setEditError(err || { message: "Status gagal diubah." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Head title="Status Matrix" />
      <Content>
        <BlockHead size="sm" className="mb-3">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                Status Matrix
              </BlockTitle>
              <BlockDes className="text-soft">
                <p className="mb-0">Lihat status & transition per object; ubah field aman status secara inline.</p>
              </BlockDes>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>

        <Block>
          <div className="card card-bordered mb-3">
            <div className="card-inner">
              <Row className="g-2 align-items-end">
                <Col xs="12" md="6" xl="4">
                  <label className="form-label">Object</label>
                  <select
                    className="form-control"
                    value={objectId}
                    disabled={loadingObjects || objects.length === 0}
                    onChange={(e) => setObjectId(e.target.value)}
                  >
                    {objects.length === 0 ? <option value="">Tidak ada object</option> : null}
                    {objects.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.id} — {item.name || item.table || "Object"}
                        {item.statusCount != null ? ` (${item.statusCount} status)` : ""}
                      </option>
                    ))}
                  </select>
                </Col>
                <Col xs="12" md="6" xl="4">
                  <div className="text-soft small">
                    {selectedObject
                      ? `Table: ${selectedObject.table || "—"} · Transition: ${selectedObject.transitionCount ?? "—"}`
                      : loadingObjects
                        ? "Memuat object..."
                        : "—"}
                  </div>
                </Col>
              </Row>
            </div>
          </div>

          {error ? <div className="alert alert-danger py-2">{error}</div> : null}
          {flash ? <div className="alert alert-success py-2">{flash}</div> : null}

          {editForm.id ? (
            <div className="card card-bordered mb-3">
              <div className="card-inner">
                <h6 className="title mb-3">Ubah Status #{editForm.id}</h6>
                {editError?.message && !editError?.errors ? (
                  <div className="alert alert-danger py-2">{editError.message}</div>
                ) : null}
                <form onSubmit={onSaveStatus}>
                  <Row className="g-3">
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Status Name</label>
                        <input
                          className={`form-control${fieldMessage(editError, "statusName") ? " error" : ""}`}
                          value={editForm.statusName}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, statusName: e.target.value }))}
                        />
                      </div>
                    </Col>
                    <Col md="6">
                      <div className="form-group">
                        <label className="form-label">Group</label>
                        <select
                          className={`form-control${fieldMessage(editError, "kodeGroup") ? " error" : ""}`}
                          value={editForm.kodeGroup}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, kodeGroup: e.target.value }))}
                        >
                          <option value="">—</option>
                          {groups.map((group) => (
                            <option key={group.value} value={group.value}>
                              {group.label}
                            </option>
                          ))}
                        </select>
                        {fieldMessage(editError, "kodeGroup") ? (
                          <span className="invalid">{fieldMessage(editError, "kodeGroup")}</span>
                        ) : null}
                      </div>
                    </Col>
                    <Col md="12">
                      <div className="form-group">
                        <label className="form-label">Description</label>
                        <input
                          className="form-control"
                          value={editForm.description}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                        />
                      </div>
                    </Col>
                    <Col xs="6" md="3">
                      <div className="form-group">
                        <label className="form-label">Mudah</label>
                        <input
                          type="number"
                          min="0"
                          max="999"
                          className="form-control"
                          value={editForm.mudah}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, mudah: e.target.value }))}
                        />
                      </div>
                    </Col>
                    <Col xs="6" md="3">
                      <div className="form-group">
                        <label className="form-label">Sedang</label>
                        <input
                          type="number"
                          min="0"
                          max="999"
                          className="form-control"
                          value={editForm.sedang}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, sedang: e.target.value }))}
                        />
                      </div>
                    </Col>
                    <Col xs="6" md="3">
                      <div className="form-group">
                        <label className="form-label">Sulit</label>
                        <input
                          type="number"
                          min="0"
                          max="999"
                          className="form-control"
                          value={editForm.sulit}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, sulit: e.target.value }))}
                        />
                      </div>
                    </Col>
                    <Col xs="6" md="3">
                      <div className="form-group">
                        <label className="form-label">Repeat</label>
                        <input
                          type="number"
                          min="0"
                          max="999"
                          className="form-control"
                          value={editForm.repeat}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, repeat: e.target.value }))}
                        />
                      </div>
                    </Col>
                  </Row>
                  <div className="mt-3 d-flex" style={{ gap: 8 }}>
                    <Button color="primary" type="submit" size="sm" disabled={saving}>
                      {saving ? "Menyimpan..." : "Simpan Status"}
                    </Button>
                    <Button
                      color="light"
                      outline
                      type="button"
                      size="sm"
                      disabled={saving}
                      onClick={() => {
                        setEditForm(emptyEdit);
                        setEditError(null);
                      }}
                    >
                      Batal
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          <Row className="g-gs">
            <Col lg="7">
              <DataTable className="scm-master-list">
                <div className="card-inner py-2 d-flex align-items-center justify-content-between">
                  <h6 className="title mb-0">Statuses</h6>
                  <span className="text-soft small">{loadingMatrix ? "Memuat..." : `${statuses.length} baris`}</span>
                </div>
                <div className="table-responsive">
                  <DataTableBody compact>
                    <DataTableHead>
                      <DataTableRow className="scm-col-main">
                        <span className="sub-text">ID</span>
                      </DataTableRow>
                      <DataTableRow className="scm-col-nama">
                        <span className="sub-text">Name</span>
                      </DataTableRow>
                      <DataTableRow className="scm-col-main">
                        <span className="sub-text">Group</span>
                      </DataTableRow>
                      <DataTableRow className="scm-col-main">
                        <span className="sub-text">Type</span>
                      </DataTableRow>
                      <DataTableRow className="nk-tb-col-tools text-end">
                        <span className="sub-text">Aksi</span>
                      </DataTableRow>
                    </DataTableHead>
                    {!loadingMatrix && statuses.length === 0 ? (
                      <DataTableItem>
                        <DataTableRow>
                          <span className="text-soft">Tidak ada status.</span>
                        </DataTableRow>
                      </DataTableItem>
                    ) : null}
                    {statuses.map((row) => (
                      <DataTableItem key={row.id}>
                        <DataTableRow className="scm-col-main">
                          <span className="tb-sub">{row.id}</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-nama">
                          <button type="button" className="btn btn-link p-0 text-start" onClick={() => openEdit(row)}>
                            {row.statusName || "—"}
                          </button>
                          {row.description ? <div className="tb-sub text-soft">{row.description}</div> : null}
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="tb-sub">{row.kodeGroup || "—"}</span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="tb-sub">{row.statusTypeName || row.statusTypeId || "—"}</span>
                        </DataTableRow>
                        <DataTableRow className="nk-tb-col-tools text-end">
                          <button type="button" className="btn btn-trigger btn-icon" title="Ubah" onClick={() => openEdit(row)}>
                            <Icon name="edit" />
                          </button>
                        </DataTableRow>
                      </DataTableItem>
                    ))}
                  </DataTableBody>
                </div>
              </DataTable>
            </Col>

            <Col lg="5">
              <DataTable className="scm-master-list">
                <div className="card-inner py-2 d-flex align-items-center justify-content-between">
                  <h6 className="title mb-0">Transitions</h6>
                  <span className="text-soft small">{loadingMatrix ? "Memuat..." : `${transitions.length} baris`}</span>
                </div>
                <div className="table-responsive">
                  <DataTableBody compact>
                    <DataTableHead>
                      <DataTableRow className="scm-col-main">
                        <span className="sub-text">From</span>
                      </DataTableRow>
                      <DataTableRow className="scm-col-main">
                        <span className="sub-text">To</span>
                      </DataTableRow>
                      <DataTableRow className="scm-col-main">
                        <span className="sub-text">Type</span>
                      </DataTableRow>
                    </DataTableHead>
                    {!loadingMatrix && transitions.length === 0 ? (
                      <DataTableItem>
                        <DataTableRow>
                          <span className="text-soft">Tidak ada transition.</span>
                        </DataTableRow>
                      </DataTableItem>
                    ) : null}
                    {transitions.map((row) => (
                      <DataTableItem key={row.id}>
                        <DataTableRow className="scm-col-main">
                          <span className="tb-sub">
                            {row.currentName || row.currentStatus}
                            {row.currentStatus != null ? ` (#${row.currentStatus})` : ""}
                          </span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="tb-sub">
                            {row.nextName || row.nextStatus}
                            {row.nextStatus != null ? ` (#${row.nextStatus})` : ""}
                          </span>
                        </DataTableRow>
                        <DataTableRow className="scm-col-main">
                          <span className="tb-sub">{row.transitionTypeLabel || row.transitionTypeId || "—"}</span>
                          {row.actionField ? (
                            <div className="tb-sub text-soft">
                              {row.actionField} {row.actionOperator || ""} {row.actionValue || ""}
                            </div>
                          ) : null}
                        </DataTableRow>
                      </DataTableItem>
                    ))}
                  </DataTableBody>
                </div>
              </DataTable>
            </Col>
          </Row>
        </Block>
      </Content>
    </>
  );
};

export default ScmWorkflowMatrixPage;
