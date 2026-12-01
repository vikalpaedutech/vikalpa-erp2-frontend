import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient from "../../api/apiClient";

const baseInput = "w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:ring-2";
const Field = ({ label, required = false, error, children }) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-medium text-slate-700">
      {label}{required && <span className="ml-1 text-red-600">*</span>}
    </span>
    {children}
    {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
  </label>
);

export default function CompleteEmployeeOnboarding() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "", contact: "", aadhaarNumber: "", panNumber: "", password: "", confirmPassword: "",
    dob: "", gender: "", address: "", emergencyContact: "", bankName: "", accountHolderName: "",
    accountNumber: "", ifsc: "", branch: "",
    educationDetails: [
      { level: "High School", institution: "", board: "", year: "", percentage: "" },
      { level: "Intermediate", institution: "", board: "", year: "", percentage: "" },
      { level: "College / Degree", institution: "", board: "", year: "", percentage: "" },
    ],
    previousEmployment: [{ organization: "", designation: "", from: "", to: "", reasonForLeaving: "" }],
  });
  const [files, setFiles] = useState({});

  useEffect(() => {
    apiClient.get(`/user-management/users/onboarding/${token}`)
      .then((r) => {
        const d = r.data?.data || {};
        setInvite(d);
        setForm((f) => ({ ...f, name: d.name || "", contact: d.contact || "" }));
      })
      .catch((e) => setError(e.response?.data?.message || "Invitation is invalid or expired."))
      .finally(() => setLoading(false));
  }, [token]);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((old) => ({ ...old, [key]: "" }));
  };
  const updateRow = (key, index, field, value) =>
    setForm((f) => ({ ...f, [key]: f[key].map((row, i) => i === index ? { ...row, [field]: value } : row) }));
  const inputClass = (key) => `${baseInput} ${fieldErrors[key] ? "border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-100" : "border-slate-300 focus:border-blue-500 focus:ring-blue-100"}`;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const errors = {};
    const required = {
      name: "Full name is mandatory.",
      contact: "Contact number is mandatory.",
      dob: "Date of birth is mandatory.",
      gender: "Please select gender.",
      emergencyContact: "Emergency contact is mandatory.",
      address: "Address is mandatory.",
      aadhaarNumber: "Aadhaar number is mandatory.",
      panNumber: "PAN number is mandatory.",
      bankName: "Bank name is mandatory.",
      accountHolderName: "Account holder name is mandatory.",
      accountNumber: "Account number is mandatory.",
      ifsc: "IFSC code is mandatory.",
      branch: "Branch is mandatory.",
      password: "Password is mandatory.",
      confirmPassword: "Please confirm your password.",
    };
    Object.entries(required).forEach(([key, message]) => {
      if (!String(form[key] || "").trim()) errors[key] = message;
    });
    if (form.aadhaarNumber && !/^\d{12}$/.test(form.aadhaarNumber.trim())) errors.aadhaarNumber = "Aadhaar number must be exactly 12 digits.";
    if (form.panNumber && !/^[A-Z]{5}\d{4}[A-Z]$/.test(form.panNumber.trim().toUpperCase())) errors.panNumber = "Enter a valid 10-character PAN (e.g. ABCDE1234F).";
    if (form.password && !/^\d{4,8}$/.test(form.password)) errors.password = "Password must contain 4 to 8 digits only.";
    if (form.confirmPassword && form.password !== form.confirmPassword) errors.confirmPassword = "Passwords do not match.";
    if (!files.aadhaar) errors.aadhaarFile = "Aadhaar document is mandatory.";
    if (!files.pan) errors.panFile = "PAN document is mandatory.";

    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError("Please correct the highlighted mandatory fields.");
      const first = document.querySelector('[aria-invalid="true"]');
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const data = new FormData();
    ["name", "contact", "aadhaarNumber", "panNumber", "password"].forEach((key) => data.append(key, form[key]));
    data.append("personalDetails", JSON.stringify({
      dob: form.dob, gender: form.gender, address: form.address, emergencyContact: form.emergencyContact,
    }));
    data.append("bankDetails", JSON.stringify({
      bankName: form.bankName, accountHolderName: form.accountHolderName,
      accountNumber: form.accountNumber, ifsc: form.ifsc, branch: form.branch,
    }));
    data.append("educationDetails", JSON.stringify(form.educationDetails));
    data.append("previousEmployment", JSON.stringify(form.previousEmployment));
    Object.entries(files).forEach(([key, file]) => {
      if (file) data.append("documents", file, `${key}__${file.name}`);
    });

    setSaving(true);
    try {
      await apiClient.post(`/user-management/users/onboarding/${token}/complete`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      navigate("/login", { state: { message: "Onboarding completed. Please log in with your email and new password." } });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to submit onboarding details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center">Verifying your invitation…</div>;
  if (!invite) return <div className="mx-auto mt-16 max-w-lg rounded-xl border p-6 text-center"><h1 className="text-xl font-semibold">Invitation unavailable</h1><p className="mt-2 text-sm text-red-600">{error}</p><Link className="mt-4 inline-block text-blue-600" to="/login">Go to login</Link></div>;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100 px-4 py-8 md:py-12">
      <form noValidate onSubmit={submit} className="mx-auto max-w-5xl space-y-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 md:p-9">
        <header className="border-b border-slate-200 pb-6">
          <p className="text-sm font-semibold tracking-wide text-blue-700">Vikalpa Foundation Trust</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Employee Onboarding</h1>
          <p className="mt-2 text-sm text-slate-500">Complete the required details below to activate your ERP account.</p>
          <div className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Invited email: <b>{invite.email}</b><span className="mx-2 text-slate-300">|</span>{invite.department} · {invite.designation}
          </div>
          <p className="mt-3 text-xs text-slate-500"><span className="text-red-600">*</span> Required fields. Educational details and previous employment are optional.</p>
        </header>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">{error}</div>}

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Basic Information</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Full name" required error={fieldErrors.name}><input aria-invalid={!!fieldErrors.name} className={inputClass("name")} value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Email"><input disabled className={`${baseInput} border-slate-200 bg-slate-100 text-slate-500`} value={invite.email} /></Field>
            <Field label="Contact number" required error={fieldErrors.contact}><input aria-invalid={!!fieldErrors.contact} type="tel" className={inputClass("contact")} value={form.contact} onChange={(e) => set("contact", e.target.value)} /></Field>
            <Field label="Date of birth" required error={fieldErrors.dob}><input aria-invalid={!!fieldErrors.dob} type="date" className={inputClass("dob")} value={form.dob} onChange={(e) => set("dob", e.target.value)} /></Field>
            <Field label="Gender" required error={fieldErrors.gender}><select aria-invalid={!!fieldErrors.gender} className={inputClass("gender")} value={form.gender} onChange={(e) => set("gender", e.target.value)}><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select></Field>
            <Field label="Emergency contact" required error={fieldErrors.emergencyContact}><input aria-invalid={!!fieldErrors.emergencyContact} type="tel" className={inputClass("emergencyContact")} value={form.emergencyContact} onChange={(e) => set("emergencyContact", e.target.value)} /></Field>
            <div className="md:col-span-2"><Field label="Address" required error={fieldErrors.address}><textarea aria-invalid={!!fieldErrors.address} className={inputClass("address")} rows="3" value={form.address} onChange={(e) => set("address", e.target.value)} /></Field></div>
            <Field label="Aadhaar number" required error={fieldErrors.aadhaarNumber}><input aria-invalid={!!fieldErrors.aadhaarNumber} inputMode="numeric" maxLength={12} className={inputClass("aadhaarNumber")} value={form.aadhaarNumber} onChange={(e) => set("aadhaarNumber", e.target.value.replace(/\D/g, "").slice(0, 12))} placeholder="12-digit Aadhaar number" /></Field>
            <Field label="PAN number" required error={fieldErrors.panNumber}><input aria-invalid={!!fieldErrors.panNumber} maxLength={10} className={inputClass("panNumber")} value={form.panNumber} onChange={(e) => set("panNumber", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10))} placeholder="ABCDE1234F" /></Field>
            <Field label="Aadhaar document (PDF/JPG/PNG)" required error={fieldErrors.aadhaarFile}><input aria-invalid={!!fieldErrors.aadhaarFile} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className={inputClass("aadhaarFile")} onChange={(e) => { setFiles((f) => ({ ...f, aadhaar: e.target.files?.[0] })); setFieldErrors((old) => ({ ...old, aadhaarFile: "" })); }} /></Field>
            <Field label="PAN document (PDF/JPG/PNG)" required error={fieldErrors.panFile}><input aria-invalid={!!fieldErrors.panFile} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className={inputClass("panFile")} onChange={(e) => { setFiles((f) => ({ ...f, pan: e.target.files?.[0] })); setFieldErrors((old) => ({ ...old, panFile: "" })); }} /></Field>
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-semibold text-slate-900">Bank Details</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              ["bankName", "Bank name"], ["accountHolderName", "Account holder name"],
              ["accountNumber", "Account number"], ["ifsc", "IFSC code"], ["branch", "Branch"],
            ].map(([key, label]) => (
              <Field key={key} label={label} required error={fieldErrors[key]}>
                <input aria-invalid={!!fieldErrors[key]} className={inputClass(key)} value={form[key]} onChange={(e) => set(key, e.target.value)} />
              </Field>
            ))}
          </div>
          <Field label="Cancelled cheque / passbook (optional)"><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className={`${baseInput} border-slate-300`} onChange={(e) => setFiles((f) => ({ ...f, bank: e.target.files?.[0] }))} /></Field>
        </section>

        <section className="space-y-4 border-t border-slate-200 pt-6">
          <div><h2 className="text-lg font-semibold text-slate-900">Educational Details</h2><p className="text-xs text-slate-500">Optional – fill these details if applicable.</p></div>
          {form.educationDetails.map((row, i) => (
            <div key={row.level} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <h3 className="mb-3 text-sm font-semibold text-slate-800">{row.level}</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {[["institution", "School / College"], ["board", "Board / University"], ["year", "Passing year"], ["percentage", "Percentage / CGPA"]].map(([key, label]) => (
                  <Field key={key} label={label}><input className={`${baseInput} border-slate-300 bg-white`} value={row[key]} onChange={(e) => updateRow("educationDetails", i, key, e.target.value)} /></Field>
                ))}
              </div>
              <div className="mt-3"><Field label="Certificate upload (optional)"><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className={`${baseInput} border-slate-300 bg-white`} onChange={(e) => setFiles((f) => ({ ...f, [`education${i}`]: e.target.files?.[0] }))} /></Field></div>
            </div>
          ))}
        </section>

        <section className="space-y-4 border-t border-slate-200 pt-6">
          <div><h2 className="text-lg font-semibold text-slate-900">Previous Employment</h2><p className="text-xs text-slate-500">Optional – fill these details if applicable.</p></div>
          {form.previousEmployment.map((row, i) => (
            <div key={i} className="grid gap-3 rounded-xl border border-slate-200 p-4 md:grid-cols-2">
              {[["organization", "Organization"], ["designation", "Designation"], ["from", "From"], ["to", "To"], ["reasonForLeaving", "Reason for leaving"]].map(([key, label]) => (
                <Field key={key} label={label}><input className={`${baseInput} border-slate-300`} value={row[key]} onChange={(e) => updateRow("previousEmployment", i, key, e.target.value)} /></Field>
              ))}
            </div>
          ))}
        </section>

        <section className="space-y-4 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-semibold text-slate-900">Create Password</h2>
          <p className="text-xs text-slate-500">Password must be 4 to 8 digits.</p>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Password" required error={fieldErrors.password}><input aria-invalid={!!fieldErrors.password} required minLength={4} maxLength={8} inputMode="numeric" type="password" className={inputClass("password")} value={form.password} onChange={(e) => set("password", e.target.value.replace(/\D/g, "").slice(0, 8))} /></Field>
            <Field label="Confirm password" required error={fieldErrors.confirmPassword}><input aria-invalid={!!fieldErrors.confirmPassword} required minLength={4} maxLength={8} inputMode="numeric" type="password" className={inputClass("confirmPassword")} value={form.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value.replace(/\D/g, "").slice(0, 8))} /></Field>
          </div>
        </section>

        <footer className="flex justify-end border-t border-slate-200 pt-6">
          <button disabled={saving} className="rounded-lg bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50">{saving ? "Submitting…" : "Submit & Activate Account"}</button>
        </footer>
      </form>
    </main>
  );
}
