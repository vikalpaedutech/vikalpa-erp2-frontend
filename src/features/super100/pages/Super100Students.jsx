import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../../../api/apiClient";
import { useAuth } from "../../../context/AuthContext";
import { getDistricts } from "../../../services/district.service";

const fields = [
  ["unqId","Unique ID"],["srn","SRN"],["rollnumber","Roll Number"],["batch","Batch"],["student","Student Name"],["father","Father Name"],["districtName","District"],["blockName","Block"],["village","Village"],["category","Category"],["gender","Gender"],["parentProfession","Parent Profession"],["parentIncome","Parent Income"],["placementDetails","Placement Details"],["admissionYear","Admission Year"],["packagesInLpa","Package (LPA)"],["collegeType","College Type"],["collegeStatus","College Status"],["course","Course"],["collegeName","College Name"],["branch","Branch"],["schoolName10th","10th School Name"],["fatherContact","Father Contact"],["personalContact","Personal Contact"],["whatsapp","WhatsApp"],["alterNateContact","Alternate Contact"]
];
const blank = () => Object.fromEntries(fields.map(([key])=>[key,""]).concat([["placementDone",false]]));
const selectionAddFields = fields.filter(([key]) => key !== "unqId");
const batchOptions=["2018-20","2019-21","2020-22","2021-23","2022-24","2023-25","2024-26","2025-27","2026-28"];
const admissionYearOptions=Array.from({length:10},(_,i)=>String(2018+i));
const collegeTypeOptions=["NIT","IIIT","AIIMS","Other Courses (GMC)","MBBS GMC","IIT","GFIT","Other"];
const inputClass="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500";
const buttonClass="rounded-lg px-4 py-2 text-sm font-medium";
const downloadBlob=(blob,name)=>{const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);};

export default function Super100Students({initialTab="manage"}) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const tab = initialTab;
  const [form,setForm]=useState(blank());
  const [editing,setEditing]=useState(null);
  const [rows,setRows]=useState([]);
  const [page,setPage]=useState(1);
  const [pagination,setPagination]=useState({total:0,totalPages:1});
  const [search,setSearch]=useState("");
  const [status,setStatus]=useState("all");
  const [loading,setLoading]=useState(false);
  const [message,setMessage]=useState("");
  const [uploadFile,setUploadFile]=useState(null);
  const [failed,setFailed]=useState([]);
  const [busy,setBusy]=useState(false);
  const [selectionRows,setSelectionRows]=useState([]);
  const [selectionDistricts,setSelectionDistricts]=useState([]);
  const [selectionFormDistricts,setSelectionFormDistricts]=useState([]);
  const [selectionCollegeTypes,setSelectionCollegeTypes]=useState([]);
  const [selectionDistrict,setSelectionDistrict]=useState("");
  const [selectionCollegeType,setSelectionCollegeType]=useState("");
  const [selectionBatch,setSelectionBatch]=useState("");
  const [selectionAdmissionYear,setSelectionAdmissionYear]=useState("");
  const [selectionFilterDraft,setSelectionFilterDraft]=useState({search:"",district:"",collegeType:"",batch:"",admissionYear:""});
  const [selectionPhoto,setSelectionPhoto]=useState(null);
  const [selectionPhotoPreview,setSelectionPhotoPreview]=useState("");
  const [selectionSearch,setSelectionSearch]=useState("");
  const [selectionPage,setSelectionPage]=useState(1);
  const [selectionPagination,setSelectionPagination]=useState({total:0,totalPages:1});
  const [selectionSummary,setSelectionSummary]=useState({total:0,collegeTypes:[]});
  const [selectionAction,setSelectionAction]=useState("");
  const [selectionReloadToken,setSelectionReloadToken]=useState(0);
  const [selectionExporting,setSelectionExporting]=useState(false);
  const [selectionDraft,setSelectionDraft]=useState(null);
  const [selectionNew,setSelectionNew]=useState(false);

  const load=async()=>{setLoading(true);try{const {data}=await apiClient.get("/student-management/super100",{params:{page,limit:20,search,status}});setRows(data.data||[]);setPagination(data.pagination||{total:0,totalPages:1});}catch(e){setMessage(e.response?.data?.message||"Unable to load records");}finally{setLoading(false);}};
  useEffect(()=>{if(tab==="manage")load();},[tab,page,search,status]);

  useEffect(()=>{if(tab==="add"){const id=new URLSearchParams(window.location.search).get("edit");if(id){(async()=>{try{const {data}=await apiClient.get(`/student-management/super100/${id}`);setForm({...blank(),...(data.data||{})});setEditing(id);}catch(e){setMessage(e.response?.data?.message||"Unable to load student for editing");}})();}}},[tab]);
  const loadSelection=async()=>{
    setLoading(true);
    try{
      const [list,districts,masterDistricts]=await Promise.all([
        apiClient.get("/student-management/super100/hs100-selection",{params:{page:selectionPage,limit:12,district:selectionDistrict,collegeType:selectionCollegeType,batch:selectionBatch,admissionYear:selectionAdmissionYear,search:selectionSearch}}),
        apiClient.get("/student-management/super100/hs100-selection/districts"),
        getDistricts({page:1,limit:1000})
      ]);
      setSelectionRows(list.data.data||[]);
      setSelectionCollegeTypes(list.data.collegeTypes||[]);
      setSelectionPagination(list.data.pagination||{total:0,totalPages:1});
      setSelectionSummary(list.data.summary||{total:list.data.pagination?.total||0,collegeTypes:[]});
      setSelectionDistricts(districts.data.data||[]);
      const districtRows=masterDistricts?.data?.districts||masterDistricts?.data||[];
      setSelectionFormDistricts(districtRows.map(d=>typeof d==="string"?d:(d.districtName||d.name||d.title)).filter(Boolean));
    }catch(e){setMessage(e.response?.data?.message||"Unable to load HS100 Selection");}
    finally{setLoading(false);setSelectionAction("");}
  };
  useEffect(()=>{if(tab==="selection")loadSelection();},[tab,selectionPage,selectionDistrict,selectionCollegeType,selectionSearch,selectionBatch,selectionAdmissionYear,selectionReloadToken]);
  const setValue=(key,value)=>setForm(old=>({...old,[key]:value}));
  const saveSelection=async(row)=>{
    setBusy(true);setMessage("");
    try{
      const fd=new FormData();
      Object.entries(row).forEach(([key,value])=>{if(value!==undefined&&value!==null&&typeof value!=="object")fd.append(key,String(value));});
      if(selectionPhoto)fd.append("photo",selectionPhoto);
      if(row.sourceId) await apiClient.patch(`/student-management/super100/hs100-selection/${row.sourceId}`,fd,{headers:{"Content-Type":"multipart/form-data"}});
      else await apiClient.post("/student-management/super100/hs100-selection",fd,{headers:{"Content-Type":"multipart/form-data"}});
      setMessage("HS100 Selection saved in hs100selectionsVerified.");
      setSelectionDraft(null);setSelectionNew(false);setSelectionPhoto(null);setSelectionPhotoPreview("");loadSelection();
    }catch(e){setMessage(e.response?.data?.message||"Unable to save HS100 Selection");}
    finally{setBusy(false);}
  };
  const startSelectionEdit=(row)=>setSelectionDraft({...row});
  const applySelectionFilters=()=>{setSelectionAction("search");setSelectionReloadToken(v=>v+1);setSelectionPage(1);setSelectionSearch(selectionFilterDraft.search);setSelectionDistrict(selectionFilterDraft.district);setSelectionCollegeType(selectionFilterDraft.collegeType);setSelectionBatch(selectionFilterDraft.batch);setSelectionAdmissionYear(selectionFilterDraft.admissionYear);};
  const clearSelectionFilters=()=>{setSelectionAction("clear");setSelectionReloadToken(v=>v+1);const empty={search:"",district:"",collegeType:"",batch:"",admissionYear:""};setSelectionFilterDraft(empty);setSelectionPage(1);setSelectionSearch("");setSelectionDistrict("");setSelectionCollegeType("");setSelectionBatch("");setSelectionAdmissionYear("");};
  const exportSelectionReport=async()=>{setSelectionExporting(true);try{const response=await apiClient.get("/student-management/super100/hs100-selection/export",{params:{district:selectionDistrict,batch:selectionBatch,admissionYear:selectionAdmissionYear,collegeType:selectionCollegeType,search:selectionSearch},responseType:"blob"});downloadBlob(response.data,"hs100-selection-report.xlsx");}catch(e){setMessage(e.response?.data?.message||"HS100 report export failed.");}finally{setSelectionExporting(false);}};
  const selectionBlank=()=>blank();
  const submit=async(e)=>{e.preventDefault();setBusy(true);setMessage("");try{if(editing){await apiClient.patch(`/student-management/super100/${editing}`,form);setMessage("Student record updated.");setEditing(null);}else{await apiClient.post("/student-management/super100",form);setMessage("Student added successfully.");setForm(blank());}}catch(err){setMessage(err.response?.data?.message||"Unable to save student");}finally{setBusy(false);}};
  const startEdit=(row)=>{window.location.href="/super100/add?edit="+row._id;};
  const deactivate=async(row)=>{const remark=window.prompt(`Remark for deactivating ${row.student||"this student"} (required):`);if(!remark?.trim())return;try{await apiClient.patch(`/student-management/super100/${row._id}/deactivate`,{remark:remark.trim()});setMessage("Student marked inactive.");load();}catch(e){setMessage(e.response?.data?.message||"Unable to deactivate");}};
  const exportData=async()=>{try{const r=await apiClient.get("/student-management/super100/export",{responseType:"blob"});downloadBlob(r.data,"super100-all-students.xlsx");}catch(e){setMessage("Export failed. Please try again.");}};
  const template=async()=>{try{const r=await apiClient.get("/student-management/super100/template",{responseType:"blob"});downloadBlob(r.data,"super100-students-template.xlsx");}catch(e){setMessage("Template download failed");}};
  const upload=async()=>{if(!uploadFile)return;setBusy(true);setFailed([]);setMessage("");const fd=new FormData();fd.append("file",uploadFile);try{const r=await apiClient.post("/student-management/super100/bulk-upload",fd,{headers:{"Content-Type":"multipart/form-data"}});setFailed(r.data.errors||[]);setMessage(`Upload complete: ${r.data.successCount} successful, ${r.data.failedCount} failed.`);}catch(e){setMessage(e.response?.data?.message||"Upload failed");}finally{setBusy(false);}};
  const downloadFailed=()=>{const csv=["Row,Student,SRN,Reason",...failed.map(x=>[x.row,x.student,x.srn,x.reason].map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(","))].join("\n");downloadBlob(new Blob([csv],{type:"text/csv"}),"super100-failed-rows.csv");};

  return <div className="p-4 md:p-6 space-y-5">
    <div><h1 className="text-2xl font-semibold text-slate-800">{tab==="selection"?"HS100 Selection":"Super 100"}</h1><p className="mt-1 text-sm text-slate-500">Manage student selections, higher education and placement outcomes.</p></div>
    {message&&<div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{message}</div>}
    {tab==="add"&&<div className="space-y-5">
      <form onSubmit={submit} className="rounded-xl border bg-white p-4 md:p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold text-slate-800">{editing?"Update Student":"Add Student"}</h2>{editing&&<button type="button" className="text-sm text-blue-600" onClick={()=>{setEditing(null);setForm(blank());}}>Cancel edit</button>}</div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map(([key,label])=><label key={key} className="space-y-1 text-sm text-slate-600"><span>{label}</span><input className={inputClass} value={form[key]??""} onChange={e=>setValue(key,e.target.value)} placeholder={label}/></label>)}
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700"><input type="checkbox" checked={!!form.placementDone} onChange={e=>setValue("placementDone",e.target.checked)}/> Placement Done</label>
        </div>
        <div className="mt-5 flex gap-2"><button disabled={busy} className={`${buttonClass} bg-blue-600 text-white disabled:opacity-50`}>{busy?"Saving...":editing?"Update Student":"Save Student"}</button><button type="button" onClick={()=>{setForm(blank());setEditing(null);}} className={`${buttonClass} bg-slate-100 text-slate-700`}>Clear</button></div>
      </form>
      <div className="rounded-xl border bg-white p-4 md:p-6 space-y-3">
        <h2 className="font-semibold text-slate-800">Bulk Upload</h2>
        <p className="text-sm text-slate-600">Download the Excel template, keep the column headings unchanged, and upload .xlsx, .xls or .csv. The second row is a sample record; replace or remove it before uploading. All fields can be left blank. For placementDone use true/false, yes/no or 1/0. Duplicate Unique IDs and invalid rows are reported in the failed log.</p>
        <button type="button" onClick={template} className={`${buttonClass} bg-slate-100 text-slate-700`}>Download Template</button>
        <div className="flex flex-wrap items-center gap-3"><input type="file" accept=".xlsx,.xls,.csv" onChange={e=>setUploadFile(e.target.files?.[0]||null)} className="text-sm"/><button type="button" disabled={!uploadFile||busy} onClick={upload} className={`${buttonClass} bg-blue-600 text-white disabled:opacity-50`}>{busy?"Uploading...":"Upload File"}</button></div>
        {failed.length>0&&<div className="flex items-center justify-between rounded-lg bg-amber-50 p-3 text-sm"><span>{failed.length} rows failed. Download the failure log to correct them.</span><button onClick={downloadFailed} className="font-semibold text-blue-700">Download Failed Log</button></div>}
      </div>
    </div>}
    {tab==="selection"&&<div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-white p-4 shadow-sm"><p className="text-sm font-medium text-slate-500">Total Students</p><p className="mt-1 text-2xl font-bold text-slate-900">{selectionSummary.total||0}</p></div>
        {(selectionSummary.collegeTypes||[]).map(item=><div key={item.collegeType} className="rounded-xl border bg-white p-4 shadow-sm"><p className="text-sm font-medium text-slate-500">{item.collegeType}</p><p className="mt-1 text-2xl font-bold text-slate-900">{item.count}</p></div>)}
      </div>
      <div className="rounded-xl border bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <input className={inputClass} value={selectionFilterDraft.search} onChange={e=>setSelectionFilterDraft(o=>({...o,search:e.target.value}))} placeholder="Search student, SRN, college..."/>
          <select className={inputClass} value={selectionFilterDraft.district} onChange={e=>setSelectionFilterDraft(o=>({...o,district:e.target.value}))}><option value="">All accessible districts</option>{selectionDistricts.map(d=><option key={d} value={d}>{d}</option>)}</select>
          <select className={inputClass} value={selectionFilterDraft.collegeType} onChange={e=>setSelectionFilterDraft(o=>({...o,collegeType:e.target.value}))}><option value="">All College Types</option>{selectionCollegeTypes.map(v=><option key={v} value={v}>{v}</option>)}</select>
          <select className={inputClass} value={selectionFilterDraft.batch} onChange={e=>setSelectionFilterDraft(o=>({...o,batch:e.target.value}))}><option value="">All Batches</option>{batchOptions.map(v=><option key={v}>{v}</option>)}</select>
          <select className={inputClass} value={selectionFilterDraft.admissionYear} onChange={e=>setSelectionFilterDraft(o=>({...o,admissionYear:e.target.value}))}><option value="">All Admission Years</option>{admissionYearOptions.map(v=><option key={v}>{v}</option>)}</select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={loading} onClick={applySelectionFilters} className={`${buttonClass} bg-blue-600 text-white disabled:opacity-60`}>{selectionAction==="search"||loading&&selectionAction==="search"?"Searching...":"Search"}</button>
          <button type="button" disabled={loading} onClick={clearSelectionFilters} className={`${buttonClass} bg-slate-100 text-slate-700 disabled:opacity-60`}>{selectionAction==="clear"?"Clearing...":"Clear Filters"}</button>
          <button type="button" disabled={selectionExporting} onClick={exportSelectionReport} className={`${buttonClass} bg-emerald-600 text-white disabled:opacity-60`}>{selectionExporting?"Exporting...":"Export Report"}</button>
          {can("super100.selection.create")&&<button className={`${buttonClass} bg-indigo-600 text-white`} onClick={()=>{setSelectionDraft(selectionBlank());setSelectionNew(true);setSelectionPhoto(null);setSelectionPhotoPreview("");}}>Add Student</button>}
        </div>
      </div>
      {selectionNew&&selectionDraft&&<div className="rounded-xl border bg-white p-4 space-y-3">
        <h2 className="font-semibold">Add HS100 Selection Student</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{selectionAddFields.map(([key,label])=><label key={key} className="text-sm text-slate-600 space-y-1"><span>{label}</span>{key==="batch"?<select className={inputClass} value={selectionDraft[key]??""} onChange={e=>setSelectionDraft(o=>({...o,[key]:e.target.value}))}><option value="">Select batch</option>{batchOptions.map(v=><option key={v}>{v}</option>)}</select>:key==="districtName"?<select className={inputClass} value={selectionDraft[key]??""} onChange={e=>setSelectionDraft(o=>({...o,[key]:e.target.value}))}><option value="">Select district</option>{selectionFormDistricts.map(v=><option key={v}>{v}</option>)}</select>:key==="admissionYear"?<select className={inputClass} value={selectionDraft[key]??""} onChange={e=>setSelectionDraft(o=>({...o,[key]:e.target.value}))}><option value="">Select year</option>{admissionYearOptions.map(v=><option key={v}>{v}</option>)}</select>:key==="collegeType"?<div className="space-y-2"><select className={inputClass} value={collegeTypeOptions.includes(selectionDraft[key])?selectionDraft[key]:(selectionDraft[key]?"Other":"")} onChange={e=>setSelectionDraft(o=>({...o,[key]:e.target.value}))}><option value="">Select college type</option>{collegeTypeOptions.map(v=><option key={v}>{v}</option>)}</select>{(selectionDraft[key]==="Other" || (!collegeTypeOptions.includes(selectionDraft[key])&&selectionDraft[key]!==""))&&<input className={inputClass} value={selectionDraft[key]==="Other"?"":(selectionDraft[key]??"")} onChange={e=>setSelectionDraft(o=>({...o,[key]:e.target.value}))} placeholder="Enter college type"/>}</div>:<input className={inputClass} value={selectionDraft[key]??""} onChange={e=>setSelectionDraft(o=>({...o,[key]:e.target.value}))}/>}</label>)}
          <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-dashed border-slate-400 p-3 space-y-2"><label className="block text-sm font-semibold">Student Photo (max 5 MB)</label><input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="text-sm" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>=5*1024*1024){setMessage("Photo must be below 5 MB.");e.target.value="";return;}setSelectionPhoto(file);setSelectionPhotoPreview(URL.createObjectURL(file));}}/>{selectionPhotoPreview&&<div className="flex items-center gap-3"><img src={selectionPhotoPreview} alt="Student photo preview" className="h-24 w-24 rounded-lg border object-cover"/><button type="button" onClick={()=>{setSelectionPhoto(null);setSelectionPhotoPreview("");}} className="text-sm font-semibold text-red-700">Remove Photo</button></div>}</div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!selectionDraft.placementDone} onChange={e=>setSelectionDraft(o=>({...o,placementDone:e.target.checked}))}/>Placement Done</label>
        </div>
        <div className="flex gap-2"><button type="button" disabled={busy} onClick={()=>saveSelection(selectionDraft)} className={`${buttonClass} bg-blue-600 text-white disabled:opacity-60`}>{busy?"Saving Student...":"Save Student"}</button><button type="button" onClick={()=>{setSelectionNew(false);setSelectionDraft(null);}} className={`${buttonClass} bg-slate-100`}>Cancel</button></div>
      </div>}
      {loading?<div className="p-8 text-center">Loading students...</div>:selectionRows.length===0?<div className="rounded-xl border-2 border-slate-700 bg-white p-8 text-center text-slate-500">No students found in your accessible districts.</div>:
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">{selectionRows.map(row=>{
        const callState=row.callingStatus||row.callingLogs?.[row.callingLogs.length-1]?.callingStatus||"";
        const cardTone=callState==="Connected"?"bg-green-50":callState==="Not Connected"?"bg-orange-50":"bg-white";
        const contacts=[["fatherContact","Father Contact"],["personalContact","Personal Contact"],["whatsapp","WhatsApp"],["alterNateContact","Alternate Contact"]].filter(([k])=>row[k]);
        return <div key={row._id} className={`rounded-xl border-2 border-black ${cardTone} p-4 shadow-sm flex flex-col gap-4`}>
          <div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-bold text-slate-900">{row.student||"Unnamed Student"}</h3><p className="text-sm font-medium text-slate-600">{row.srn||"NA"} · {row.districtName||"NA"}</p></div><span className="rounded-full border border-slate-400 bg-white/70 px-3 py-1 text-xs font-semibold">{callState||"Not Called"}</span></div>
          {contacts.length>0&&<div className="rounded-lg border border-slate-400 bg-white/80 p-3"><h4 className="mb-2 text-sm font-extrabold text-slate-900">Contact Numbers</h4><div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{contacts.map(([k,label])=><div key={k}><div className="text-xs font-bold text-slate-700">{label}</div><a className="font-semibold text-blue-700 underline" href={`tel:${String(row[k]).replace(/[^+0-9]/g,"")}`}>{row[k]}</a></div>)}</div></div>}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">{fields.filter(([k])=>!["unqId","fatherContact","personalContact","whatsapp","alterNateContact"].includes(k)).map(([k,label])=><div key={k} className="min-w-0"><div className="text-sm font-extrabold text-slate-800">{label}</div><div className="break-words text-slate-700">{k==="placementDone"?(row[k]?"Yes":"No"):(row[k]||"-")}</div></div>)}</div>
          <div className="mt-auto border-t border-slate-400 pt-3">
            <div className="mb-2 text-sm font-extrabold text-slate-900">Latest Calling Log</div>
            {row.callingLogs?.length?<div className="rounded-lg bg-white/80 p-3 text-sm"><div className="font-bold">{row.callingLogs[row.callingLogs.length-1].callingStatus} · {row.callingLogs[row.callingLogs.length-1].callingSubStatus}</div><p className="text-slate-700">{row.callingLogs[row.callingLogs.length-1].notes||"No notes"}</p></div>:<p className="text-sm text-slate-500">No calling activity recorded.</p>}
            {can("super100.selection.update")&&<button onClick={()=>navigate(`/super100/selection/${row.sourceId||row._id}/edit`)} className="mt-3 w-full rounded-lg border border-blue-800 bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow hover:bg-blue-800">Edit Details & Calling Log</button>}
          </div>
        </div>;
      })}</div>}
      <div className="flex justify-between text-sm text-slate-600"><span>{selectionPagination.total||0} students · Page {selectionPage} of {selectionPagination.totalPages||1}</span><div className="flex gap-2"><button disabled={selectionPage<=1} onClick={()=>setSelectionPage(v=>v-1)} className={`${buttonClass} bg-slate-100 disabled:opacity-40`}>Previous</button><button disabled={selectionPage>=(selectionPagination.totalPages||1)} onClick={()=>setSelectionPage(v=>v+1)} className={`${buttonClass} bg-slate-100 disabled:opacity-40`}>Next</button></div></div>
    </div>}
    {tab==="manage"&&<div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3"><input className={`${inputClass} max-w-md`} value={search} onChange={e=>{setPage(1);setSearch(e.target.value);}} placeholder="Search name, father, SRN, roll no, district or college"/><select className={inputClass+" max-w-44"} value={status} onChange={e=>{setPage(1);setStatus(e.target.value);}}><option value="all">All Students</option><option value="active">Active</option><option value="inactive">Inactive</option></select>{can("super100.view")&&<button type="button" onClick={exportData} className={`${buttonClass} bg-emerald-600 text-white`}>Export All Data</button>}</div>
      <div className="overflow-x-auto rounded-xl border bg-white"><table className="min-w-[1100px] w-full text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr>{["Student","SRN","Roll No.","Batch","District","College","Placement","Status","Actions"].map(x=><th key={x} className="px-3 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y">{loading?<tr><td colSpan="9" className="p-6 text-center">Loading...</td></tr>:rows.length===0?<tr><td colSpan="9" className="p-6 text-center text-slate-500">No students found.</td></tr>:rows.map(row=><tr key={row._id} className="text-slate-700"><td className="px-3 py-3 font-medium">{row.student||"-"}<div className="text-xs text-slate-400">{row.father}</div></td><td className="px-3 py-3">{row.srn||"-"}</td><td className="px-3 py-3">{row.rollnumber||"-"}</td><td className="px-3 py-3">{row.batch||"-"}</td><td className="px-3 py-3">{row.districtName||"-"}</td><td className="px-3 py-3">{row.collegeName||"-"}</td><td className="px-3 py-3">{row.placementDone?"Yes":"No"}</td><td className="px-3 py-3"><span className={row.isActive?"text-green-700":"text-red-600"}>{row.isActive?"Active":"Inactive"}</span>{row.inactiveRemark&&<div className="max-w-36 text-xs text-slate-400">{row.inactiveRemark}</div>}</td><td className="px-3 py-3"><div className="flex gap-2">{can("super100.update")&&<button onClick={()=>startEdit(row)} className="text-blue-700">Edit</button>}{row.isActive&&can("super100.delete")&&<button onClick={()=>deactivate(row)} className="text-red-600">Deactivate</button>}</div></td></tr>)}</tbody></table></div>
      <div className="flex items-center justify-between text-sm text-slate-600"><span>{pagination.total||0} records · Page {page} of {pagination.totalPages||1}</span><div className="flex gap-2"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)} className={`${buttonClass} bg-slate-100 disabled:opacity-40`}>Previous</button><button disabled={page>=(pagination.totalPages||1)} onClick={()=>setPage(p=>p+1)} className={`${buttonClass} bg-slate-100 disabled:opacity-40`}>Next</button></div></div>
    </div>}
  </div>;
}
