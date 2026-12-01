import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { completePublicOnboarding, getPublicOnboardingInvitation } from "../../../services/onboarding.service";

const initial = {
  basicInformation: { fullName: "", dateOfBirth: "", gender: "", contact: "", address: "" },
  identity: { aadhaarNumber: "", panNumber: "" },
  bankDetails: { accountHolderName: "", bankName: "", accountNumber: "", ifscCode: "" },
  education: {
    highSchool: { board: "", institution: "", passingYear: "", percentage: "" },
    intermediate: { board: "", institution: "", passingYear: "", percentage: "" },
    college: { degree: "", institution: "", passingYear: "", percentage: "" }
  },
  previousEmployment: { companyName: "", designation: "", employmentDuration: "", lastDrawnSalary: "", reasonForLeaving: "" }
};

export default function CompleteOnboarding() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invitation, setInvitation] = useState(null);
  const [form, setForm] = useState(initial);
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [panFile, setPanFile] = useState(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    getPublicOnboardingInvitation(token)
      .then((response) => {
        const data = response.data;
        setInvitation(data);
        setForm((current) => ({ ...current, basicInformation: { ...current.basicInformation, fullName: data.name || "", contact: data.contact || "" } }));
      })
      .catch((err) => setError(err.response?.data?.message || "This invitation link is invalid or expired."))
      .finally(() => setLoading(false));
  }, [token]);

  const update = (section, field, value, nested = null) => {
    setForm((current) => ({
      ...current,
      [section]: nested
        ? { ...current[section], [nested]: { ...current[section][nested], [field]: value } }
        : { ...current[section], [field]: value }
    }));
  };

  const submit = async (event) => {
    event.preventDefault(); setError(""); setSuccess("");
    if (password.length < 8) return setError("Password must contain at least 8 characters.");
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (!aadhaarFile || !panFile) return setError("Please upload both Aadhaar and PAN documents.");
    try {
      setSaving(true);
      const payload = new FormData();
      payload.append("details", JSON.stringify(form));
      payload.append("password", password);
      payload.append("aadhaarFile", aadhaarFile);
      payload.append("panFile", panFile);
      const response = await completePublicOnboarding(token, payload);
      setSuccess(response.message || "Onboarding completed successfully.");
      setTimeout(() => navigate("/login", { replace: true }), 1800);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to submit onboarding details.");
    } finally { setSaving(false); }
  };

  const field = (label, section, name, type = "text", required = false, nested = null) => (
    <label className="block text-sm font-medium text-slate-700">{label}
      <input type={type} required={required} value={nested ? form[section][nested][name] : form[section][name]} onChange={(e) => update(section, name, e.target.value, nested)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" />
    </label>
  );

  if (loading) return <div className="flex min-h-screen items-center justify-center text-slate-600">Verifying your invitation...</div>;
  if (!invitation) return <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4"><div className="w-full max-w-lg rounded-xl bg-white p-8 text-center shadow"><h1 className="text-xl font-bold text-slate-900">Invitation unavailable</h1><p className="mt-2 text-sm text-red-600">{error}</p><button onClick={() => navigate("/login")} className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-white">Go to Login</button></div></div>;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6"><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Vikalpa Foundation Trust</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Employee Onboarding</h1><p className="mt-2 text-slate-600">Complete the details below to activate your ERP account.</p></div>
        <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900"><div className="font-semibold">{invitation.name}</div><div>{invitation.email} · {invitation.department} · {invitation.designation}</div></div>
        <form onSubmit={submit} className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">1. Basic Information</h2><div className="grid gap-4 md:grid-cols-2">
            {field("Full Name", "basicInformation", "fullName", "text", true)}
            {field("Date of Birth", "basicInformation", "dateOfBirth", "date", true)}
            <label className="block text-sm font-medium text-slate-700">Gender<select required value={form.basicInformation.gender} onChange={(e) => update("basicInformation", "gender", e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select></label>
            {field("Contact Number", "basicInformation", "contact", "tel", true)}
            <div className="md:col-span-2">{field("Current Address", "basicInformation", "address")}</div>
          </div></section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">2. Aadhaar & PAN Details</h2><div className="grid gap-4 md:grid-cols-2">
            {field("Aadhaar Number", "identity", "aadhaarNumber", "text", true)}
            {field("PAN Number", "identity", "panNumber", "text", true)}
            <label className="block text-sm font-medium text-slate-700">Upload Aadhaar Card (PDF/JPG/PNG)<input required type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setAadhaarFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-sm" /></label>
            <label className="block text-sm font-medium text-slate-700">Upload PAN Card (PDF/JPG/PNG)<input required type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setPanFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-sm" /></label>
          </div></section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">3. Bank Details</h2><div className="grid gap-4 md:grid-cols-2">
            {field("Account Holder Name", "bankDetails", "accountHolderName")}
            {field("Bank Name", "bankDetails", "bankName")}
            {field("Account Number", "bankDetails", "accountNumber")}
            {field("IFSC Code", "bankDetails", "ifscCode")}
          </div></section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">4. Educational Details</h2><div className="space-y-5">
            {["highSchool", "intermediate", "college"].map((level) => <div key={level} className="rounded-lg border border-slate-100 p-4"><h3 className="mb-3 font-semibold capitalize">{level === "highSchool" ? "High School" : level === "intermediate" ? "Intermediate" : "College / Degree"}</h3><div className="grid gap-3 md:grid-cols-2">
              {level === "college" ? field("Degree", "education", "degree", "text", false, level) : field("Board", "education", "board", "text", false, level)}
              {field("Institution", "education", "institution", "text", false, level)}
              {field("Passing Year", "education", "passingYear", "text", false, level)}
              {field("Percentage / CGPA", "education", "percentage", "text", false, level)}
            </div></div>)}
          </div></section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">5. Previous Employment</h2><div className="grid gap-4 md:grid-cols-2">
            {field("Company Name", "previousEmployment", "companyName")}
            {field("Designation", "previousEmployment", "designation")}
            {field("Employment Duration", "previousEmployment", "employmentDuration")}
            {field("Last Drawn Salary", "previousEmployment", "lastDrawnSalary")}
            <div className="md:col-span-2">{field("Reason for Leaving", "previousEmployment", "reasonForLeaving")}</div>
          </div></section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold">6. Create Account Password</h2><div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Password<input required minLength="8" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
            <label className="block text-sm font-medium text-slate-700">Confirm Password<input required minLength="8" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          </div></section>
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {success && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}
          <button disabled={saving} type="submit" className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? "Submitting..." : "Submit Onboarding & Continue to Login"}</button>
        </form>
      </div>
    </div>
  );
}
