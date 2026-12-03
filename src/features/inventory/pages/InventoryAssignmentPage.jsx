import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAssignmentOptions, listAssignments, cancelAssignment, listInventoryTransactions,
} from "../services/inventory.service";

const prettyDate = (value) => value ? new Date(value).toLocaleDateString("en-IN") : "—";

export default function InventoryAssignmentPage({ view = "assignments" }) {
  const navigate = useNavigate();
  const [options, setOptions] = useState({ centers: [], users: [] });
  const [assignmentType, setAssignmentType] = useState("CENTER");
  const [assignments, setAssignments] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [optionResponse, assignmentResponse, transactionResponse] = await Promise.all([
        getAssignmentOptions(), listAssignments(), listInventoryTransactions(),
      ]);
      const optionData = optionResponse?.data?.data || {};
      setOptions({ centers: optionData.centers || [], users: optionData.users || [] });
      setAssignments(assignmentResponse?.data?.data || []);
      setTransactions(transactionResponse?.data?.data || []);
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load assignment data.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const centerCards = useMemo(() => {
    const centers = options.centers || [];
    if (assignmentType === "CENTER") {
      return centers.map((center) => ({ key: center._id, center, classId: "", className: "All Classes" }));
    }
    return centers.flatMap((center) => (center.availableClasses || []).map((classValue) => ({
      key: `${center._id}-${classValue}`, center, classId: String(classValue), className: `Class ${classValue}`,
    })));
  }, [options.centers, assignmentType]);

  const openCenterAssignment = (entry) => {
    const query = new URLSearchParams({
      assignmentType,
      districtId: entry.center.districtId?._id || entry.center.districtId || "",
      blockId: entry.center.blockId?._id || entry.center.blockId || "",
      centerId: entry.center._id,
      ...(assignmentType === "CLASS" ? { classId: entry.classId, className: entry.className } : {}),
    });
    navigate(`/admin/inventory/assignments/new?${query.toString()}`);
  };

  const openEmployeeAssignment = (user) => {
    const query = new URLSearchParams({ assignmentType: "INDIVIDUAL", userId: user._id });
    navigate(`/admin/inventory/assignments/new?${query.toString()}`);
  };

  const cancel = async (row) => {
    if (!window.confirm(`Cancel ${row.assignmentId}? Assigned assets will return to Central Inventory.`)) return;
    setError(""); setSuccess("");
    try {
      await cancelAssignment(row._id);
      setSuccess(`${row.assignmentId} cancelled. Assets returned to Central Inventory.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || "Unable to cancel assignment.");
    }
  };

  const title = view === "transactions" ? "Inventory Movement History" : "Asset Assignment";
  return <div className="min-h-full space-y-5 p-4 sm:p-6 lg:p-8">
    <div>
      <p className="text-xs font-black uppercase tracking-wider text-indigo-600">Administrations / Region Inventory</p>
      <h1 className="mt-1 text-2xl font-black text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">{view === "transactions" ? "Track every assignment and return movement." : "Choose a Center, Classroom or individual employee to assign inventory."}</p>
    </div>
    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}

    {view === "assignments" && <>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-black text-slate-900">Select Assignment Type</h2>
            <p className="mt-1 text-xs text-slate-500">The cards below will change according to the selected assignment type.</p>
          </div>
          <select aria-label="Assignment Type" className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-semibold sm:w-72"
            value={assignmentType} onChange={(e) => setAssignmentType(e.target.value)}>
            <option value="CENTER">Center</option>
            <option value="CLASS">Class / Classroom</option>
            <option value="INDIVIDUAL">Individual Employee</option>
          </select>
        </div>
      </section>

      {loading ? <div className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">Loading assignment destinations...</div>
        : assignmentType === "INDIVIDUAL" ? (
          options.users.length ? <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {options.users.map((user) => <article key={user._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-lg font-black text-violet-700">{(user.name || user.userId || "U").slice(0, 1).toUpperCase()}</div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-black text-slate-900">{user.name || user.userId || "Unnamed Employee"}</h3>
                  <p className="mt-1 break-all text-xs text-slate-500">{user.userId || user.email || "Employee"}</p>
                  {user.email && <p className="mt-1 break-all text-xs text-slate-500">{user.email}</p>}
                </div>
              </div>
              <button type="button" onClick={() => openEmployeeAssignment(user)} className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700">Assign Asset</button>
            </article>)}
          </section> : <div className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">No active employees found.</div>
        ) : (
          centerCards.length ? <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {centerCards.map((entry) => <article key={entry.key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-black text-slate-900">{entry.center.centerName}</h3>
                  <p className="mt-1 text-xs text-slate-500">{entry.center.districtId?.districtName || "—"}, {entry.center.blockId?.blockName || "—"}</p>
                </div>
                <span className="shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">{entry.className}</span>
              </div>
              {entry.center.centerCode && <p className="mt-3 text-xs text-slate-400">Center Code: {entry.center.centerCode}</p>}
              <button type="button" onClick={() => openCenterAssignment(entry)} className="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700">Assign Asset</button>
            </article>)}
          </section> : <div className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">{assignmentType === "CLASS" ? "No active Center with configured classes found." : "No active Centers found."}</div>
        )}
    </>}

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b p-4"><h2 className="font-black text-slate-900">{view === "transactions" ? "Movement Records" : "Assignment History"}</h2></div>
      {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading...</div> : view === "transactions" ? (!transactions.length ? <div className="p-10 text-center text-sm text-slate-500">No movement records found.</div> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Transaction ID","Date","Asset","Type","From","To","Performed By","Remarks"].map(x => <th key={x} className="px-3 py-3">{x}</th>)}</tr></thead><tbody>{transactions.map(t => <tr key={t._id} className="border-t"><td className="px-3 py-3 font-semibold">{t.transactionId}</td><td className="px-3 py-3">{prettyDate(t.transactionDate)}</td><td className="px-3 py-3">{t.assetCode || t.assetId?.assetId || "—"}</td><td className="px-3 py-3">{t.transactionType}</td><td className="px-3 py-3">{t.fromLocation?.type || "—"}</td><td className="px-3 py-3">{[t.toLocation?.districtName,t.toLocation?.blockName,t.toLocation?.centerName,t.toLocation?.className,t.toLocation?.userName].filter(Boolean).join(" / ") || t.toLocation?.type}</td><td className="px-3 py-3">{t.performedBy?.name || "—"}</td><td className="px-3 py-3">{t.remarks || "—"}</td></tr>)}</tbody></table></div>) : (!assignments.length ? <div className="p-10 text-center text-sm text-slate-500">No assignments created yet.</div> : <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Assignment ID","Date","Type","Destination / Assigned To","Assets","Assigned By","Status","Action"].map(x => <th key={x} className="px-3 py-3">{x}</th>)}</tr></thead><tbody>{assignments.map(a => <tr key={a._id} className="border-t align-top"><td className="px-3 py-3 font-semibold">{a.assignmentId}</td><td className="px-3 py-3">{prettyDate(a.assignmentDate)}</td><td className="px-3 py-3">{a.assignmentType}</td><td className="px-3 py-3">{[a.destination?.districtName,a.destination?.blockName,a.destination?.centerName,a.destination?.className,a.assignedTo?.name].filter(Boolean).join(" / ") || "—"}</td><td className="px-3 py-3"><div className="space-y-1">{(a.items || []).map(i => <div key={i._id}>{i.assetCode} · {i.itemName}</div>)}</div></td><td className="px-3 py-3">{a.assignedBy?.name || "—"}</td><td className="px-3 py-3">{a.status}</td><td className="px-3 py-3">{a.status === "ACTIVE" && <button onClick={() => cancel(a)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700">Cancel</button>}</td></tr>)}</tbody></table></div>)}
    </section>
  </div>;
}
