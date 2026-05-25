import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#fcd34d";

const ABI = [
  { name: "fund", type: "function", stateMutability: "payable", inputs: [], outputs: [] },
  { name: "setVotingPower", type: "function", stateMutability: "nonpayable", inputs: [{ name: "member", type: "address" }, { name: "power", type: "uint256" }], outputs: [] },
  { name: "submit", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "recipient", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "support", type: "bool" }], outputs: [] },
  { name: "execute", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getProposal", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "proposer", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "recipient", type: "address" }, { name: "amount", type: "uint256" }, { name: "votesFor", type: "uint256" }, { name: "votesAgainst", type: "uint256" }, { name: "executed", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyProposals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "hasVoted", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "voter", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "votingPower", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256" }] },
  { name: "treasury", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "admin", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { name: "totalProposals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Proposal = { proposer: string; title: string; description: string; recipient: string; amount: bigint; votesFor: bigint; votesAgainst: bigint; executed: boolean; createdAt: bigint };

function ProposalCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getProposal", args: [id] });
  const { data: voted } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasVoted", args: [id, address ?? "0x0000000000000000000000000000000000000000"] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const p = data as Proposal;
  const total = Number(p.votesFor + p.votesAgainst);
  const forPct = total > 0 ? Math.round(Number(p.votesFor) * 100 / total) : 0;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700 }}>{p.title}</span>
        <span style={{ color: ACCENT, fontWeight: 700 }}>{formatEther(p.amount)} ETH</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{p.description}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>Recipient: {p.recipient.slice(0, 14)}...</div>
      <div style={{ display: "flex", gap: 4, marginBottom: 6, fontSize: 13 }}>
        <span style={{ color: "#4ade80" }}>For: {p.votesFor.toString()}</span>
        <span style={{ color: "#64748b" }}> / </span>
        <span style={{ color: "#f87171" }}>Against: {p.votesAgainst.toString()}</span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: "#374151", overflow: "hidden", marginBottom: 12 }}>
        <div style={{ height: "100%", width: `${forPct}%`, background: "#4ade80" }} />
      </div>
      {!p.executed && !voted && (
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [id, true] })} disabled={isPending || isLoading}>Vote For ✓</button>
          <button style={{ ...s.btn, background: "#374151", color: "#f87171", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [id, false] })} disabled={isPending || isLoading}>Vote Against ✗</button>
        </div>
      )}
      {voted && !p.executed && <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>You voted</div>}
      {!p.executed && (
        <button style={{ ...s.btn, background: "#1e2533", color: "#94a3b8", fontSize: 12, padding: "6px 14px", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "execute", args: [id] })} disabled={isPending || isLoading}>Execute</button>
      )}
      {p.executed && <span style={{ fontSize: 12, color: "#4ade80" }}>✓ Executed</span>}
    </div>
  );
}

export default function App() {
  const { isConnected, address } = useAccount();
  const [tab, setTab] = useState<"proposals" | "submit" | "admin">("proposals");
  const [form, setForm] = useState({ title: "", description: "", recipient: "", amount: "0.1" });
  const [fundAmt, setFundAmt] = useState("0.5");
  const [memberAddr, setMemberAddr] = useState("");
  const [memberPower, setMemberPower] = useState("100");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: treasury } = useReadContract({ address: ADDR, abi: ABI, functionName: "treasury" });
  const { data: myPower } = useReadContract({ address: ADDR, abi: ABI, functionName: "votingPower", args: [address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: adminAddr } = useReadContract({ address: ADDR, abi: ABI, functionName: "admin" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalProposals" });
  const isAdmin = address?.toLowerCase() === (adminAddr as string)?.toLowerCase();
  const ids = Array.from({ length: Number(total ?? 0) }, (_, i) => BigInt(i)).reverse();

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🏛️ GrantDAO</div><div style={{ fontSize: 13, color: "#64748b" }}>Community treasury grants • {total?.toString() ?? 0} proposals</div></div>
        <ConnectButton />
      </div>
      {isConnected && (
        <div style={{ ...s.card, background: "#0f172a", marginBottom: 24, display: "flex", gap: 24 }}>
          <div><div style={{ fontSize: 12, color: "#64748b" }}>Treasury</div><div style={{ fontSize: 24, fontWeight: 700, color: ACCENT }}>{treasury ? formatEther(treasury as bigint) : "0"} ETH</div></div>
          <div><div style={{ fontSize: 12, color: "#64748b" }}>Your Voting Power</div><div style={{ fontSize: 24, fontWeight: 700, color: "#94a3b8" }}>{myPower?.toString() ?? 0}</div></div>
        </div>
      )}
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to participate in governance</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "proposals")} onClick={() => setTab("proposals")}>Proposals</button>
            <button style={s.tab(tab === "submit")} onClick={() => setTab("submit")}>Submit</button>
            {isAdmin && <button style={s.tab(tab === "admin")} onClick={() => setTab("admin")}>Admin</button>}
          </div>
          {tab === "proposals" && <div>{ids.length ? ids.map(id => <ProposalCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No proposals yet</div>}</div>}
          {tab === "submit" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Submit Grant Proposal</div>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Fund development of..." />
              <label style={s.label}>Description</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What will the grant be used for?" />
              <label style={s.label}>Recipient Address</label>
              <input style={s.input} value={form.recipient} onChange={e => setForm({ ...form, recipient: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Amount Requested (ETH)</label>
              <input type="number" style={s.input} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} step="0.01" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "submit", args: [form.title, form.description, form.recipient as `0x${string}`, parseEther(form.amount || "0")] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Submitting..." : "Submit Proposal 🏛️"}
              </button>
            </div>
          )}
          {tab === "admin" && isAdmin && (
            <div>
              <div style={s.card}>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Fund Treasury</div>
                <label style={s.label}>Amount (ETH)</label>
                <input type="number" style={s.input} value={fundAmt} onChange={e => setFundAmt(e.target.value)} step="0.1" />
                <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "fund", value: parseEther(fundAmt || "0") })} disabled={isPending || confirming}>Fund Treasury</button>
              </div>
              <div style={s.card}>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Set Voting Power</div>
                <label style={s.label}>Member Address</label>
                <input style={s.input} value={memberAddr} onChange={e => setMemberAddr(e.target.value)} placeholder="0x..." />
                <label style={s.label}>Voting Power</label>
                <input type="number" style={s.input} value={memberPower} onChange={e => setMemberPower(e.target.value)} />
                <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "setVotingPower", args: [memberAddr as `0x${string}`, BigInt(memberPower)] })} disabled={isPending || confirming}>Set Power</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
