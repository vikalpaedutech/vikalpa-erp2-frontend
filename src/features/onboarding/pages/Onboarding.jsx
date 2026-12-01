import { useCallback, useEffect, useState } from "react";
import { getOnboardingInvitations, getOnboardingOptions, sendOnboardingInvitation } from "../../../services/onboarding.service";

const makeUserId = () => String(Math.floor(1000000000 + Math.random() * 9000000000));
const initialForm = { userId: makeUserId(), name: "", email: "", contact: "", password: "", departmentId: "", designationId: "", roleId: "" };

export default function Onboarding() {
  const [form, setForm] = useState(() => ({ ...initialForm, userId: makeUserId() }));
  const [options, setOptions] = useState({ departments: [], designations: [], roles: [] });
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [optionResponse, invitationResponse] = await Promise.all([getOnboardingOptions(), getOnboardingInvitations()]);
      setOptions(optionResponse.data || { departments: [], designations: [], roles: [] });
      setInvitations(invitationResponse.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load onboarding data.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value, ...(name === "departmentId" ? { designationId: "" } : {}) }));
  };

  const submit = async (event) => {
    event.preventDefault(); setError(""); setSuccess("");
    try {
      setSaving(true);
      await sendOnboardingInvitation(form);
      setSuccess(`Invitation sent to ${form.email}.`);
      setForm({ ...initialForm, userId: makeUserId() });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send invitation.");
    } finally { setSaving(false); }
  };

  const designations = options.designations.filter((item) => String(item.departmentId?._id || item.departmentId) === form.departmentId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Employee Onboarding</h1>
        <p className="mt-1 text-sm text-slate-500">Invite new employees to complete their ERP profile and activate their account.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">Add User / Send Invitation</h2>
        <form onSubmit={submit} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">User ID
            <input readOnly name="userId" value={form.userId} className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-slate-600" />
          </label>
          <label className="text-sm font-medium text-slate-700">Name
            <input required name="name" value={form.name} onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Employee full name" />
          </label>
          <label className="text-sm font-medium text-slate-700">Email
            <input required type="email" name="email" value={form.email} onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="employee@example.com" />
          </label>
          <label className="text-sm font-medium text-slate-700">Contact
            <input required name="contact" value={form.contact} onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Mobile number" />
          </label>
          <label className="text-sm font-medium text-slate-700">Temporary Password
            <input required type="password" minLength="8" name="password" value={form.password} onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Temporary password" />
          </label>
          <label className="text-sm font-medium text-slate-700">Department
            <select required name="departmentId" value={form.departmentId} onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
              <option value="">Select department</option>
              {options.departments.map((item) => <option key={item._id} value={item._id}>{item.departmentName}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">Designation
            <select required name="designationId" value={form.designationId} onChange={change} disabled={!form.departmentId} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-100">
              <option value="">Select designation</option>
              {designations.map((item) => <option key={item._id} value={item._id}>{item.designation}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700 md:col-span-2">Role
            <select required name="roleId" value={form.roleId} onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
              <option value="">Select role</option>
              {options.roles.map((item) => <option key={item._id} value={item._id}>{item.roleName} ({item.roleCode})</option>)}
            </select>
          </label>
          {error && <p className="md:col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p className="md:col-span-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}
          <div className="md:col-span-2 flex justify-end">
            <button disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? "Sending..." : "Send Invitation"}</button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-semibold text-slate-800">Sent Invitations</h2></div>
        {loading ? <p className="p-6 text-sm text-slate-500">Loading invitations...</p> : invitations.length === 0 ? <p className="p-6 text-sm text-slate-500">No invitations sent yet.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Designation</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Expires</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{invitations.map((item) => <tr key={item._id}><td className="px-4 py-3"><div className="font-medium text-slate-800">{item.name}</div><div className="text-xs text-slate-500">{item.email}</div></td><td className="px-4 py-3">{item.departmentId?.departmentName || "—"}</td><td className="px-4 py-3">{item.designationId?.designation || "—"}</td><td className="px-4 py-3">{item.roleId?.roleName || "—"}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${item.status === "Completed" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{item.status}</span></td><td className="px-4 py-3">{new Date(item.expiresAt).toLocaleDateString()}</td></tr>)}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
