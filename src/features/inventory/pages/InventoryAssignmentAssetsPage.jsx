import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useEffect } from "react";
import { getAssignmentOptions, createAssignment } from "../services/inventory.service";

const control = "mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm";
const label = "block text-xs font-bold text-slate-600";

export default function InventoryAssignmentAssetsPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const assignmentType = params.get("assignmentType") || "CENTER";
  const districtId = params.get("districtId") || "";
  const blockId = params.get("blockId") || "";
  const centerId = params.get("centerId") || "";
  const classId = params.get("classId") || "";
  const className = params.get("className") || "";
  const userId = params.get("userId") || "";

  const [options, setOptions] = useState({ assets: [], categories: [], items: [], users: [], centers: [] });
  const [loading, setLoading] = useState(true);
  const [categoryId, setCategoryId] = useState("");
  const [itemId, setItemId] = useState("");
  const [filtersApplied, setFiltersApplied] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [assignmentDate, setAssignmentDate] = useState(new Date().toISOString().slice(0, 10));
  const [handoverPerson, setHandoverPerson] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    getAssignmentOptions().then((response) => {
      if (!active) return;
      const data = response?.data?.data || {};
      setOptions({
        assets: data.assets || [], categories: data.categories || [],
        items: data.items || [], users: data.users || [], centers: data.centers || [],
      });
    }).catch((e) => setError(e.response?.data?.message || "Unable to load inventory filters."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const selectedUser = options.users.find((u) => u._id === userId);
  const selectedCenter = options.centers.find((c) => c._id === centerId);
  const availableItems = useMemo(() => options.items.filter((item) => !categoryId || (item.categoryId?._id || item.categoryId) === categoryId), [options.items, categoryId]);
  const filteredAssets = useMemo(() => options.assets.filter((asset) => {
    const assetCategory = asset.categoryId?._id || asset.categoryId;
    const assetItem = asset.itemId?._id || asset.itemId;
    return (!categoryId || assetCategory === categoryId) && (!itemId || assetItem === itemId);
  }), [options.assets, categoryId, itemId]);

  const toggleAsset = (id) => setSelectedIds((old) => old.includes(id) ? old.filter((x) => x !== id) : [...old, id]);
  const submit = async (event) => {
    event.preventDefault();
    if (!selectedIds.length) { setError("Please select at least one available asset."); return; }
    setSaving(true); setError(""); setSuccess("");
    try {
      await createAssignment({
        assignmentType, districtId: districtId || undefined, blockId: blockId || undefined,
        centerId: centerId || undefined, classId: assignmentType === "CLASS" ? classId : undefined,
        userId: assignmentType === "INDIVIDUAL" ? userId : undefined,
        assignmentDate, handoverPerson, remarks, assetIds: selectedIds,
      });
      setSuccess(`${selectedIds.length} asset(s) assigned successfully.`);
      setSelectedIds([]);
      setTimeout(() => navigate("/admin/inventory/assignments"), 700);
    } catch (e) {
      setError(e.response?.data?.message || "Unable to assign selected assets.");
    } finally { setSaving(false); }
  };

  const destinationTitle = assignmentType === "INDIVIDUAL"
    ? (selectedUser?.name || selectedUser?.userId || "Selected Employee")
    : `${selectedCenter?.centerName || "Selected Center"}${assignmentType === "CLASS" ? ` · ${className || `Class ${classId}`}` : ""}`;

  return <div className="min-h-full space-y-5 p-4 sm:p-6 lg:p-8">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-xs font-black uppercase tracking-wider text-indigo-600">Administrations / Region Inventory / Asset Assignment</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900">Assign Assets</h1>
        <p className="mt-1 text-sm text-slate-500">Filter available inventory, select assets and confirm assignment.</p>
      </div>
      <button type="button" onClick={() => navigate("/admin/inventory/assignments")} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700">← Back to Assignments</button>
    </div>

    <section className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 sm:p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-indigo-600">Assigning To · {assignmentType}</p>
      <h2 className="mt-1 text-lg font-black text-slate-900">{destinationTitle}</h2>
      {assignmentType !== "INDIVIDUAL" && <p className="mt-1 text-sm text-slate-600">{selectedCenter?.districtId?.districtName || "District"} · {selectedCenter?.blockId?.blockName || "Block"}</p>}
      {assignmentType === "INDIVIDUAL" && selectedUser?.email && <p className="mt-1 text-sm text-slate-600">{selectedUser.email}</p>}
    </section>

    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}

    <form onSubmit={submit} className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="font-black text-slate-900">Filter Inventory</h2>
          <p className="mt-1 text-xs text-slate-500">Only unassigned assets currently marked AVAILABLE will be displayed.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <label className={label}>Category Filter
            <select className={control} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setItemId(""); setFiltersApplied(false); setSelectedIds([]); }}>
              <option value="">All Categories</option>
              {options.categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
            </select>
          </label>
          <label className={label}>Items Filter
            <select className={control} value={itemId} onChange={(e) => { setItemId(e.target.value); setFiltersApplied(false); setSelectedIds([]); }}>
              <option value="">All Items</option>
              {availableItems.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
            </select>
          </label>
          <div className="flex items-end">
            <button type="button" disabled={loading} onClick={() => { setFiltersApplied(true); setSelectedIds([]); }}
              className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Apply Filters</button>
          </div>
        </div>
      </section>

      {filtersApplied && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
          <div><h2 className="font-black text-slate-900">Available Assets</h2><p className="mt-1 text-xs text-slate-500">Select the assets to assign to this destination.</p></div>
          <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">{selectedIds.length} selected · {filteredAssets.length} available</span>
        </div>
        {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading assets...</div>
          : !filteredAssets.length ? <div className="p-8 text-center text-sm text-slate-500">No available assets match the selected filters.</div>
          : <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Select</th><th className="px-4 py-3">Asset ID</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Item</th><th className="px-4 py-3">Brand / Model</th><th className="px-4 py-3">Serial Number</th></tr></thead>
              <tbody>{filteredAssets.map((asset) => <tr key={asset._id} className="border-t hover:bg-slate-50">
                <td className="px-4 py-3"><input aria-label={`Select ${asset.assetId}`} type="checkbox" checked={selectedIds.includes(asset._id)} onChange={() => toggleAsset(asset._id)} /></td>
                <td className="px-4 py-3 font-semibold text-slate-900">{asset.assetId || "—"}</td>
                <td className="px-4 py-3">{asset.categoryId?.name || "—"}</td>
                <td className="px-4 py-3">{asset.itemId?.name || "—"}</td>
                <td className="px-4 py-3">{[asset.brand, asset.modelNumber].filter(Boolean).join(" / ") || "—"}</td>
                <td className="px-4 py-3">{asset.serialNumber || "—"}</td>
              </tr>)}</tbody>
            </table>
          </div>}
      </section>}

      {filtersApplied && <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-black text-slate-900">Assignment Details</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <label className={label}>Assignment Date<input required type="date" className={control} value={assignmentDate} onChange={(e) => setAssignmentDate(e.target.value)} /></label>
          <label className={label}>Handover Person<input className={control} value={handoverPerson} onChange={(e) => setHandoverPerson(e.target.value)} placeholder="Person receiving equipment" /></label>
          <label className={label}>Remarks<input className={control} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional remarks" /></label>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={saving || !selectedIds.length} className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Assigning..." : `Confirm Assignment (${selectedIds.length})`}</button>
        </div>
      </section>}
    </form>
  </div>;
}
