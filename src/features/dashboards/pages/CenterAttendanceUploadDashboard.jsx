import { useEffect, useState } from "react";
import { getCenterAttendanceUploadDashboard, exportCenterAttendanceUploadDashboard, getCenterAttendanceUploadFileUrl } from "../services/dashboard.service";
import { DashboardHeader, ErrorBox, ExportButton, LoadingBox, ProgramBatchFilters, RegionFilters, today, useDashboardOptions } from "../components/dashboardCommon";

export default function CenterAttendanceUploadDashboard() {
  const { options } = useDashboardOptions();
  const [filters, setFilters] = useState({ programId: "", batchId: "", districtId: "", blockId: "", centerId: "", from: today(), to: today(), notUploaded: false });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    if ((options.programs.length > 1 || options.batches.length > 1) && (!filters.programId || !filters.batchId)) {
      setError("Select Program and Batch because multiple program/batch assignments are available.");
      return;
    }
    try {
      setLoading(true); setError("");
      setData((await getCenterAttendanceUploadDashboard(filters)).data);
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load center upload dashboard");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (options.programs.length === 1 && options.batches.length === 1) {
      setFilters((x) => ({ ...x, programId: String(options.programs[0]._id), batchId: String(options.batches[0]._id) }));
    }
  }, [options.programs, options.batches]);

  const exportExcel = async () => {
    try { setExporting(true); await exportCenterAttendanceUploadDashboard(filters); }
    catch (e) { setError(e.response?.data?.message || "Unable to export upload status"); }
    finally { setExporting(false); }
  };

  const openFile = async (row) => {
    if (!row.attendanceId) return;
    try {
      const response = await getCenterAttendanceUploadFileUrl(row.attendanceId);
      const url = response?.data?.data?.url || response?.data?.url;
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      else setError("File link is not available for this upload.");
    } catch (e) { setError(e.response?.data?.message || "Unable to open uploaded file"); }
  };

  return <div className="min-h-full space-y-6 p-4 sm:p-6 lg:p-8">
    <DashboardHeader eyebrow="Dashboards / Center Attendance Upload" title="Center-wise Attendance Upload">
      <ExportButton permission="dashboard.center-attendance-upload.export" onClick={exportExcel} loading={exporting}>Export Excel</ExportButton>
    </DashboardHeader>
    <ProgramBatchFilters filters={filters} setFilters={setFilters} options={options} mandatory={options.programs.length > 1} showDate onApply={load} />
    <RegionFilters filters={filters} setFilters={setFilters} options={options} onApply={load} notMarkedLabel="Not Uploaded" />
    <ErrorBox message={error} />
    {loading ? <LoadingBox text="Loading center upload status..." /> : data ? <>
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-white p-5"><p className="text-xs font-black uppercase text-slate-400">Total</p><p className="mt-2 text-3xl font-black">{data.summary.total}</p></div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5"><p className="text-xs font-black uppercase text-emerald-700">Total Uploaded</p><p className="mt-2 text-3xl font-black text-emerald-800">{data.summary.uploaded}</p></div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5"><p className="text-xs font-black uppercase text-amber-700">Pending</p><p className="mt-2 text-3xl font-black text-amber-800">{data.summary.pending}</p></div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-black text-slate-900">District / Block / Center Upload Status</h2></div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500"><tr>{["#","District","Block","Center","Batch","Upload Status","File"].map((label) => <th key={label} className="whitespace-nowrap px-4 py-3 font-black">{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(data.table || []).map((row, index) => <tr key={`${row.attendanceId || "pending"}-${row.centerId}-${row.batchId}`} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-500">{index + 1}</td><td className="px-4 py-3">{row.district || "-"}</td><td className="px-4 py-3">{row.block || "-"}</td><td className="px-4 py-3">{row.center || "-"}</td><td className="px-4 py-3">{row.batch || "-"}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${row.uploaded ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{row.uploaded ? "Uploaded" : "Pending"}</span></td>
                <td className="px-4 py-3">{row.attendanceId ? <button onClick={() => openFile(row)} className="font-bold text-indigo-600 hover:underline">{row.fileName || "View File"}</button> : <span className="text-slate-400">-</span>}</td>
              </tr>)}
              {!data.table?.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No upload records found for the selected filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </> : null}
  </div>;
}
