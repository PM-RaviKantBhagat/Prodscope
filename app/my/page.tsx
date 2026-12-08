import type { Metadata } from "next";
import MyProgress from "@/components/MyProgress";
import ProgressView from "@/components/ProgressView";
import SyncPanel from "@/components/SyncPanel";
import DataControls from "@/components/DataControls";
import AccountCard from "@/components/AccountCard";
import { getNavGroups } from "@/lib/navGroups";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your progress | Prodscope" };

export default async function MyPage() {
  const groups = await getNavGroups();
  return (
    <article className="page">
      <div className="eyebrow">Your progress</div>
      <h1>How your thinking is changing</h1>
      <AccountCard />
      <ProgressView />
      <SyncPanel />
      <DataControls />
      <details className="pg-reading">
        <summary>Your library reading list</summary>
        <MyProgress groups={groups} />
      </details>
    </article>
  );
}
