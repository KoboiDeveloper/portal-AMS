import React from "react";
import { useLocation } from "react-router-dom";
import Head from "../../../layout/head/Head";
import Content from "../../../layout/content/Content";
import { BlockDes, BlockHead, BlockHeadContent, BlockTitle } from "../../../components/block/Block";
import { findScmMenuItem } from "./shell/scmMenu";

const ScmModulePage = () => {
  const { pathname } = useLocation();
  const base = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) || "/" : pathname;
  const item = findScmMenuItem(path);
  const title = item?.label || "SCM";

  return (
    <>
      <Head title={title} />
      <Content>
        <BlockHead size="sm">
          <BlockHeadContent>
            <BlockTitle page tag="h3">
              {title}
            </BlockTitle>
            <BlockDes className="text-soft">
              <p>Menu ini sudah ada di SCM. Halaman kerjanya menyusul.</p>
            </BlockDes>
          </BlockHeadContent>
        </BlockHead>
      </Content>
    </>
  );
};

export default ScmModulePage;
