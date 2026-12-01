import { useCallback, useEffect, useMemo, useState } from "react";
import apiClient from "../../../api/apiClient";

const payload = (response) => response?.data?.data ?? response?.data ?? {};
const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "mb-1 block text-sm font-medium text-slate-700";
const documentLabels = { aadhaar: "Aadhaar", pan: "PAN", bank: "Bank", education0: "High School", education1: "Intermediate", education2: "Degree" };

export default function EmployeeOnboarding() {
  const [view, setView] = useState("list");
  const [form, setForm] = useState({ name: "", email: "", contact: "", departmentId: "", designationId: "", roleId: "", joiningDate: "" });
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState({ totalUsers: 0, currentPage: 1, totalPages: 0, limit: 50 });
  const [page, setPage] = useState(1);
  const [draftFilters, setDraftFilters] = useState({ departmentId: "", designationId: "", roleId: "", status: "", search: "" });
  const [filters, setFilters] = useState({ departmentId: "", designationId: "", roleId: "", status: "", search: "" });
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadEmployees = useCallback(async () => {
    try {
      const response = await apiClient.get("/user-management/users/onboarding/employees", {
        params: { ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)), page, limit: 50 },
      });
      const data = payload(response);
      setEmployees(Array.isArray(data.employees) ? data.employees : []);
      setPagination(data.pagination || { totalUsers: 0, currentPage: page, totalPages: 0, limit: 50 });
    } catch (e) { setError(e.response?.data?.message || "Unable to load employee records."); }
  }, [filters, page]);

  useEffect(() => {
    let alive = true;
    apiClient.get("/user-management/users/onboarding/options")
      .then((response) => {
        if (!alive) return;
        const data = payload(response);
        setDepartments(data.departments || []);
        setDesignations(data.designations || []);
        setRoles(data.roles || []);
      })
      .catch((e) => { if (alive) setError(e.response?.data?.message || "Unable to load dropdown values."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => { loadEmployees(); }, [loadEmployees]);

  useEffect(() => {
    if (!form.departmentId) { setDesignations((old) => old); return; }
    apiClient.get("/designation", { params: { departmentId: form.departmentId, isActive: true, limit: 100 } })
      .then((r) => { const data = payload(r); setDesignations(data.designations || (Array.isArray(data) ? data : [])); })
      .catch((e) => setError(e.response?.data?.message || "Unable to load designations."));
  }, [form.departmentId]);

  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  const selectedDepartment = useMemo(() => departments.find((d) => d._id === form.departmentId), [departments, form.departmentId]);

  const submit = async (event) => {
    event.preventDefault(); setError(""); setMessage(""); setSending(true);
    try {
      await apiClient.post("/user-management/users/onboarding/invitations", form);
      setMessage(`Invitation sent successfully to ${form.email}.`);
      setForm({ name: "", email: "", contact: "", departmentId: "", designationId: "", roleId: "", joiningDate: "" });
      setDesignations([]);
      setView("list");
      await loadEmployees();
    } catch (e) { setError(e.response?.data?.message || "Unable to send invitation."); }
    finally { setSending(false); }
  };

  const removeEmployee = async (employee) => {
    if (!window.confirm(`Delete ${employee.name || employee.email}? This will remove the user and their role, designation and access mappings. Shared department/designation/role master records will not be deleted.`)) return;
    setDeleting(employee._id); setError(""); setMessage("");
    try {
      await apiClient.delete(`/user-management/users/onboarding/employees/${employee._id}`);
      setMessage(`${employee.name || employee.email} deleted successfully.`);
      await loadEmployees();
    } catch (e) { setError(e.response?.data?.message || "Unable to delete employee."); }
    finally { setDeleting(""); }
  };

  const statusLabel = (employee) => employee.onboardingStatus === "completed" ? "Completed" : "Invitation sent";
  const documentStatus = (employee) => {
    const docs = employee.documents || { uploaded: [], pending: ["aadhaar", "pan"] };
    const uploaded = docs.uploaded || [];
    const pending = docs.pending || [];
    return (
      <div className="min-w-48 space-y-1">
        <div className="flex flex-wrap gap-1">{uploaded.map((key) => <span key={key} className="rounded bg-green-50 px-2 py-0.5 text-xs text-green-700">{documentLabels[key] || key} ✓</span>)}</div>
        {pending.length > 0 && <div className="flex flex-wrap gap-1">{pending.map((key) => <span key={key} className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{documentLabels[key] || key} pending</span>)}</div>}
        {!uploaded.length && !pending.length && <span className="text-xs text-slate-400">No documents required</span>}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div>
        <p className="text-sm font-medium text-blue-600">HR Management</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">Employee Onboarding</h1>
        <p className="mt-1 text-sm text-slate-500">Manage employee invitations, onboarding progress and submitted documents.</p>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <button type="button" onClick={() => { setView("list"); setError(""); }} className={view === "list" ? "font-semibold text-blue-700" : "text-slate-500 hover:text-blue-700"}>Employee Onboarding</button>
        {view === "form" && <><span className="text-slate-300">/</span><span className="font-semibold text-slate-900">Add User</span></>}
      </div>

      {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {message && <div role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</div>}

      {view === "list" ? (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <div><h2 className="font-semibold text-slate-900">Employees</h2><p className="text-sm text-slate-500">Invited employees and existing users ({pagination.totalUsers})</p></div>
            <button type="button" onClick={() => { setError(""); setMessage(""); setView("form"); }} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">+ Add User</button>
          </div>
          <div className="grid gap-3 border-b bg-slate-50 p-4 md:grid-cols-5">
            <input className={inputClass} placeholder="Search name, email, ID…" value={draftFilters.search} onChange={(e) => setDraftFilters((f) => ({ ...f, search: e.target.value }))} />
            <select className={inputClass} value={draftFilters.departmentId} onChange={(e) => setDraftFilters((f) => ({ ...f, departmentId: e.target.value, designationId: "" }))}><option value="">All departments</option>{departments.map((d) => <option key={d._id} value={d._id}>{d.departmentName}</option>)}</select>
            <select className={inputClass} value={draftFilters.designationId} onChange={(e) => setDraftFilters((f) => ({ ...f, designationId: e.target.value }))}><option value="">All designations</option>{designations.filter((d) => !draftFilters.departmentId || String(d.departmentId?._id || d.departmentId) === draftFilters.departmentId).map((d) => <option key={d._id} value={d._id}>{d.designation}</option>)}</select>
            <select className={inputClass} value={draftFilters.roleId} onChange={(e) => setDraftFilters((f) => ({ ...f, roleId: e.target.value }))}><option value="">All roles</option>{roles.map((r) => <option key={r._id} value={r._id}>{r.roleName}</option>)}</select>
            <select className={inputClass} value={draftFilters.status} onChange={(e) => setDraftFilters((f) => ({ ...f, status: e.target.value }))}><option value="">All statuses</option><option value="invited">Invitation sent</option><option value="completed">Completed</option></select>
            <div className="flex flex-wrap gap-2 md:col-span-5">
              <button type="button" onClick={() => { setPage(1); setFilters({ ...draftFilters }); }} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Search</button>
              <button type="button" onClick={() => { const cleared = { departmentId: "", designationId: "", roleId: "", status: "", search: "" }; setDraftFilters(cleared); setFilters(cleared); setPage(1); }} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Clear</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Designation</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Joining date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Documents</th><th className="px-4 py-3">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((employee) => <tr key={employee._id} className="align-top hover:bg-slate-50">
                  <td className="px-4 py-3"><div className="font-medium text-slate-900">{employee.name || "—"}</div><div className="text-xs text-slate-500">{employee.email}</div><div className="text-xs text-slate-400">{employee.userId || ""}</div></td>
                  <td className="px-4 py-3">{employee.departmentId?.departmentName || "—"}</td>
                  <td className="px-4 py-3">{employee.designationId?.designation || "—"}</td>
                  <td className="px-4 py-3">{employee.role?.roleName || "—"}</td>
                  <td className="px-4 py-3">{employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString("en-IN") : "—"}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${employee.onboardingStatus === "completed" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{statusLabel(employee)}</span></td>
                  <td className="px-4 py-3">{documentStatus(employee)}</td>
                  <td className="px-4 py-3"><button type="button" disabled={deleting === employee._id} onClick={() => removeEmployee(employee)} className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">{deleting === employee._id ? "Deleting…" : "Delete"}</button></td>
                </tr>)}
                {!employees.length && <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-500">No employee records found.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
            <p className="text-sm text-slate-500">
              Showing {pagination.totalUsers === 0 ? 0 : (page - 1) * 50 + 1}–{Math.min(page * 50, pagination.totalUsers)} of {pagination.totalUsers} employees
            </p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
              <span className="text-sm text-slate-600">Page {page} of {Math.max(pagination.totalPages, 1)}</span>
              <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))} className="rounded-lg border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40">Next</button>
            </div>
          </div>
        </section>
      ) : (
        <form onSubmit={submit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
            <div><h2 className="font-semibold text-slate-900">Add User</h2><p className="text-sm text-slate-500">The employee will receive a secure onboarding link by email.</p></div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">7-day invitation</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label><span className={labelClass}>Name</span><input className={inputClass} value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Employee name" /></label>
            <label><span className={labelClass}>Email address *</span><input required type="email" className={inputClass} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="name@example.com" /></label>
            <label><span className={labelClass}>Contact number</span><input className={inputClass} value={form.contact} onChange={(e) => update("contact", e.target.value)} placeholder="Mobile number" /></label>
            <label><span className={labelClass}>Joining date</span><input type="date" className={inputClass} value={form.joiningDate} onChange={(e) => update("joiningDate", e.target.value)} /></label>
            <label><span className={labelClass}>Department *</span><select required className={inputClass} value={form.departmentId} onChange={(e) => setForm((old) => ({ ...old, departmentId: e.target.value, designationId: "" }))}><option value="">Select department</option>{departments.map((d) => <option key={d._id} value={d._id}>{d.departmentName}</option>)}</select></label>
            <label><span className={labelClass}>Designation *</span><select required disabled={!form.departmentId} className={inputClass} value={form.designationId} onChange={(e) => update("designationId", e.target.value)}><option value="">Select designation</option>{designations.map((d) => <option key={d._id} value={d._id}>{d.designation}</option>)}</select>{selectedDepartment && <span className="mt-1 block text-xs text-slate-400">Showing designations for {selectedDepartment.departmentName}</span>}</label>
            <label><span className={labelClass}>Role *</span><select required className={inputClass} value={form.roleId} onChange={(e) => update("roleId", e.target.value)}><option value="">Select role</option>{roles.map((r) => <option key={r._id} value={r._id}>{r.roleName} ({r.roleCode})</option>)}</select></label>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <p className="text-xs text-slate-500">{loading ? "Loading dropdown values…" : "The account is activated after the employee submits onboarding."}</p>
            <div className="flex gap-2"><button type="button" onClick={() => setView("list")} className="rounded-lg border px-4 py-2.5 text-sm">Cancel</button><button disabled={loading || sending} type="submit" className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">{sending ? "Sending…" : "Send Invitation"}</button></div>
          </div>
        </form>
      )}
    </div>
  );
}
