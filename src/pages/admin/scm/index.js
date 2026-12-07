import React, { useEffect, useState } from "react";
import { Card } from "reactstrap";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { Col, Row } from "../../../components/grid/Grid";
import {
  Block,
  BlockBetween,
  BlockDes,
  BlockHead,
  BlockHeadContent,
  BlockTitle,
} from "../../../components/block/Block";
import { useAuth } from "../../../context/AuthContext";

const formatDate = (value) =>
  value.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const formatTime = (value) =>
  value.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

const ScmHomePage = () => {
  const { user } = useAuth();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const name = user?.employeeName || user?.username || "User";

  return (
    <>
      <Head title="SCM Dashboard" />
      <Content>
        <BlockHead size="sm">
          <BlockBetween>
            <BlockHeadContent>
              <BlockTitle page tag="h3">
                SCM Dashboard
              </BlockTitle>
              <BlockDes className="text-soft">
                <p>Selamat datang, {name}.</p>
              </BlockDes>
            </BlockHeadContent>
            <BlockHeadContent>
              <span className="text-soft">{formatDate(now)}</span>
            </BlockHeadContent>
          </BlockBetween>
        </BlockHead>
        <Block>
          <Row className="g-gs">
            <Col sm="6" lg="4">
              <Card className="card-bordered h-100">
                <div className="card-inner">
                  <div className="card-title-group align-start mb-2">
                    <div className="card-title">
                      <h6 className="title">Jam hari ini</h6>
                      <p>Waktu berjalan di perangkat ini.</p>
                    </div>
                  </div>
                  <div className="nk-sale-data">
                    <span className="amount">{formatTime(now)}</span>
                    <span className="sub-title">{formatDate(now)}</span>
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </Block>
      </Content>
    </>
  );
};

export default ScmHomePage;
