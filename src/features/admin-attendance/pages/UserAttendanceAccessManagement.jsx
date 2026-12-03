import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import { getActiveDesignations, getActiveUsers, getUserAttendanceAccessConfig, saveUserAttendanceAccessConfig } from "../services/adminAttendance.service";

export default function UserAttendanceAccessManagement() {
  const [accessMode, setAccessMode] = useState("Designation Wise");
  const [accessType, setAccessType] = useState("Attendance Management");
  const [designations, setDesignations] = useState([]);
  const [users, setUsers] = useState([]);
  const [entries, setEntries] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const sources = useMemo(() => accessMode === "Designation Wise" ? designations : users, [accessMode, designations, users]);
  const targetOptions = useMemo(() => designations.map((d) => ({ value: String(d._id), label: d.designation || d.designationName || d.name || "Unnamed designation" })), [designations]);

  const load = async () => {
    try {
      setLoading(true); setError(""); setSuccess("");
      const [designationResponse, userResponse, configResponse] = await Promise.all([
        getActiveDesignations(), getActiveUsers(), getUserAttendanceAccessConfig({ accessType, accessMode }),
      ]);
      const designationList = designationResponse?.data?.designations || designationResponse?.data || [];
      const userList = userResponse?.data?.users || userResponse?.data || [];
      setDesignations(Array.isArray(designationList) ? designationList : []);
      setUsers(Array.isArray(userList) ? userList : []);
      const config = configResponse?.data?.data?.entries || [];
      const next = {};
      config.forEach((row) => {
        const sourceId = accessMode === "Designation Wise" ? row.designationId?._id : row.userId?._id;
        if (sourceId) next[String(sourceId)] = (row.allowedDesignationIds || []).map((item) => String(item._id || item));
      });
      setEntries(next);
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load attendance access settings.");
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [accessMode, accessType]);

  const save = async () => {
    try {
      setSaving(true); setError(""); setSuccess("");
      const payloadEntries = sources.map((source) => {
        const id = String(source._id);
        return {
          ...(accessMode === "Designation Wise" ? { designationId: id } : { userId: id }),
          allowedDesignationIds: entries[id] || [],
        };
      });
      await saveUserAttendanceAccessConfig({ accessType, accessMode, entries: payloadEntries });
      setSuccess("Attendance access settings saved successfully.");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to save attendance access settings.");
    } finally { setSaving(false); }
  };

  const sourceName = (source) => accessMode === "Designation Wise"
    ? (source.designation || source.designationName || source.name || "-")
    : `${source.name || source.userId || source.email || "Unnamed user"}${source.email ? ` (${source.email})` : ""}`;

  return <div className="min-h-full space-y-6 p-4 sm:p-6 lg:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs font-black uppercase tracking-wider text-indigo-600">Administrations / Attendance</p><h1 className="mt-1 text-2xl font-black text-slate-900">User Attendance Access Management</h1><p className="mt-1 text-sm text-slate-500">Control which designations can be viewed by each designation or user.</p></div>
      <button onClick={save} disabled={loading || saving} className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving..." : "Save Access"}</button>
    </div>
    <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">Access Mode
        <select value={accessMode} onChange={(e) => setAccessMode(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case text-slate-800"><option>Designation Wise</option><option>User Wise</option></select>
      </label>
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">Access Type
        <select value={accessType} onChange={(e) => setAccessType(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium normal-case text-slate-800"><option>Attendance Management</option><option>User Attendance</option></select>
      </label>
    </section>
    {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    {success && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-black text-slate-900">{accessMode === "Designation Wise" ? "Designations" : "Users"} and Attendance To Access</h2><p className="mt-1 text-xs text-slate-500">Select one or more designations whose attendance records may be viewed.</p></div>
      {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading access settings...</div> : <div className="divide-y divide-slate-100">
        {sources.map((source) => {
          const id = String(source._id);
          const selected = entries[id] || [];
          return <div key={id} className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(220px,0.8fr)_minmax(300px,1.5fr)] md:items-center">
            <div><p className="text-sm font-bold text-slate-800">{sourceName(source)}</p>{accessMode === "User Wise" && source.designationId?.designation && <p className="mt-1 text-xs text-slate-500">Designation: {source.designationId.designation}</p>}</div>
            <Select
              isMulti
              isClearable
              options={targetOptions}
              value={targetOptions.filter((option) => selected.includes(option.value))}
              onChange={(items) => setEntries((current) => ({ ...current, [id]: (items || []).map((item) => item.value) }))}
              placeholder="Select designations to access..."
              className="text-sm min-w-0"
              classNamePrefix="attendance-access"
              menuPortalTarget={typeof document !== "undefined" ? document.body : null}
              menuPosition="fixed"
              menuPlacement="auto"
              styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }), menu: (base) => ({ ...base, zIndex: 9999, minWidth: "100%" }), control: (base) => ({ ...base, minHeight: 42 }) }}
            />
          </div>;
        })}
        {!sources.length && <p className="p-8 text-center text-sm text-slate-500">No active {accessMode === "Designation Wise" ? "designations" : "users"} found.</p>}
      </div>}
    </section>
  </div>;
}
