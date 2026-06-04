import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#f97316";

const ABI = [
  { name: "registerMentor", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "expertise", type: "string" }, { name: "bio", type: "string" }, { name: "sessionPrice", type: "uint256" }], outputs: [] },
  { name: "bookSession", type: "function", stateMutability: "payable", inputs: [{ name: "mentor", type: "address" }, { name: "topic", type: "string" }, { name: "scheduledAt", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "completeSession", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getMentor", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "tuple", components: [{ name: "addr", type: "address" }, { name: "name", type: "string" }, { name: "expertise", type: "string" }, { name: "bio", type: "string" }, { name: "sessionPrice", type: "uint256" }, { name: "totalSessions", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getRecentMentors", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "addr", type: "address" }, { name: "name", type: "string" }, { name: "expertise", type: "string" }, { name: "bio", type: "string" }, { name: "sessionPrice", type: "uint256" }, { name: "totalSessions", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMySessions", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getMentorSessions", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalMentors", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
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

type Mentor = { addr: string; name: string; expertise: string; bio: string; sessionPrice: bigint; totalSessions: bigint; active: boolean };

function MentorCard({ mentor }: { mentor: Mentor }) {
  const [topic, setTopic] = useState(""); const [date, setDate] = useState(""); const [showBook, setShowBook] = useState(false);
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 16 }}>{mentor.name}</span>
        <span style={{ color: ACCENT, fontWeight: 700 }}>{formatEther(mentor.sessionPrice)} ETH/session</span>
      </div>
      <div style={{ fontSize: 13, color: "#60a5fa", marginBottom: 4 }}>{mentor.expertise}</div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{mentor.bio}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>{mentor.totalSessions.toString()} sessions completed</div>
      {showBook ? (
        <div>
          <input style={s.input} value={topic} onChange={e => setTopic(e.target.value)} placeholder="Topic to discuss..." />
          <input type="datetime-local" style={s.input} value={date} onChange={e => setDate(e.target.value)} />
          <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => { writeContract({ address: ADDR, abi: ABI, functionName: "bookSession", args: [mentor.addr as `0x${string}`, topic, BigInt(Math.floor(new Date(date).getTime() / 1000))], value: mentor.sessionPrice }); setShowBook(false); }} disabled={isPending || isLoading}>Book Session</button>
          <button style={{ ...s.btn, background: "#1e2533", color: "#e2e8f0" }} onClick={() => setShowBook(false)}>Cancel</button>
        </div>
      ) : (
        <button style={s.btn} onClick={() => setShowBook(true)}>Book Session</button>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"mentors" | "register">("mentors");
  const [form, setForm] = useState({ name: "", expertise: "", bio: "", price: "0.05" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: mentors } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecentMentors", args: [20n] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalMentors" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🎓 MentorMatch</div><div style={{ fontSize: 13, color: "#64748b" }}>Connect with on-chain mentors • {total?.toString() ?? 0} mentors</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to find or become a mentor</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "mentors")} onClick={() => setTab("mentors")}>Find Mentors</button>
            <button style={s.tab(tab === "register")} onClick={() => setTab("register")}>Become Mentor</button>
          </div>
          {tab === "mentors" && <div>{(mentors as Mentor[])?.filter(m => m.active).map((m, i) => <MentorCard key={i} mentor={m} />) ?? <div style={{ color: "#64748b", padding: 20 }}>No mentors yet</div>}</div>}
          {tab === "register" && (
            <div style={s.card}>
              <label style={s.label}>Display Name</label>
              <input style={s.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your name..." />
              <label style={s.label}>Expertise</label>
              <input style={s.input} value={form.expertise} onChange={e => setForm({ ...form, expertise: e.target.value })} placeholder="Smart Contract Security, DeFi, React..." />
              <label style={s.label}>Bio</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder="Your experience and what you teach..." />
              <label style={s.label}>Session Price (ETH)</label>
              <input type="number" style={s.input} value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} step="0.01" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "registerMentor", args: [form.name, form.expertise, form.bio, parseEther(form.price || "0")] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Registering..." : "Register as Mentor 🎓"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
