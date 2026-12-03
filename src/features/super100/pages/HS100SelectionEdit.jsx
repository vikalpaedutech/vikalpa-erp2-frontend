import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import apiClient from "../../../api/apiClient";
import { getDistricts } from "../../../services/district.service";

const fields = [
  ["unqId","Unique ID"],["srn","SRN"],["rollnumber","Roll Number"],["batch","Batch"],["student","Student Name"],["father","Father Name"],["districtName","District"],["blockName","Block"],["village","Village"],["category","Category"],["gender","Gender"],["parentProfession","Parent Profession"],["parentIncome","Parent Income"],["placementDetails","Placement Details"],["admissionYear","Admission Year"],["packagesInLpa","Package (LPA)"],["collegeType","College Type"],["collegeStatus","College Status"],["course","Course"],["collegeName","College Name"],["branch","Branch"],["schoolName10th","10th School Name"],["fatherContact","Father Contact"],["personalContact","Personal Contact"],["whatsapp","WhatsApp"],["alterNateContact","Alternate Contact"]
];
const input="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none";
const batchOptions=["2018-20","2019-21","2020-22","2021-23","2022-24","2023-25","2024-26","2025-27","2026-28"];
const admissionYearOptions=Array.from({length:10},(_,i)=>String(2018+i));
const collegeTypeOptions=["NIT","IIIT","AIIMS","Other Courses (GMC)","MBBS GMC","IIT","GFIT","Other"];
const btn="rounded-lg px-4 py-2 text-sm font-semibold";
export default function HS100SelectionEdit(){
 const {id}=useParams(), navigate=useNavigate();
 const [record,setRecord]=useState({});
 const [districtOptions,setDistrictOptions]=useState([]);
 const [photoFile,setPhotoFile]=useState(null);
 const [photoPreview,setPhotoPreview]=useState("");
 const [removePhoto,setRemovePhoto]=useState(false);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[message,setMessage]=useState("");
 const [callStatus,setCallStatus]=useState(""),[callSubStatus,setCallSubStatus]=useState(""),[notes,setNotes]=useState("");
 useEffect(()=>{(async()=>{try{
   const [{data},districtResponse]=await Promise.all([
    apiClient.get(`/student-management/super100/hs100-selection/${id}`),
    getDistricts({page:1,limit:1000})
   ]);
   setRecord(data.data||{});
   setPhotoPreview(data.data?.photo?.previewUrl||"");
   const districtRows=districtResponse?.data?.districts||districtResponse?.data||[];
   setDistrictOptions(districtRows.map(d=>typeof d==="string"?d:(d.districtName||d.name||d.title)).filter(Boolean));
  }catch(e){setMessage(e.response?.data?.message||"Unable to load student");}finally{setLoading(false);}})();},[id]);
 const set=(k,v)=>setRecord(o=>({...o,[k]:v}));
 const buildPayload=()=>{const fd=new FormData();fields.forEach(([key])=>fd.append(key,record[key]??""));fd.append("placementDone",String(!!record.placementDone));if(photoFile)fd.append("photo",photoFile);if(removePhoto)fd.append("removePhoto","true");return fd;};
 const save=async(e)=>{e.preventDefault();setSaving(true);setMessage("");try{await apiClient.patch(`/student-management/super100/hs100-selection/${record.sourceId||id}`,buildPayload(),{headers:{"Content-Type":"multipart/form-data"}});navigate("/super100/selection",{replace:true});}catch(e){setMessage(e.response?.data?.message||"Unable to save changes");}finally{setSaving(false);}};
 const saveCall=async()=>{if(!callStatus||!callSubStatus){setMessage("Select calling status and sub-status.");return;}setSaving(true);setMessage("");try{
   const fd=buildPayload();fd.append("callingLog",JSON.stringify({callingStatus:callStatus,callingSubStatus:callSubStatus,notes}));
   const {data}=await apiClient.patch(`/student-management/super100/hs100-selection/${record.sourceId||id}`,fd,{headers:{"Content-Type":"multipart/form-data"}});
   setRecord(data.data||record);setCallStatus("");setCallSubStatus("");setNotes("");setMessage("Calling log and student changes saved.");
  }catch(e){setMessage(e.response?.data?.message||"Unable to save calling log");}finally{setSaving(false);}};
 if(loading)return <div className="p-6">Loading student...</div>;
 return <div className="mx-auto max-w-6xl space-y-5 p-4 md:p-6">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-slate-500">Super 100 / HS100 Selection</p><h1 className="text-2xl font-bold text-slate-900">Edit Student Details</h1></div><button onClick={()=>navigate("/super100/selection")} className={`${btn} border border-slate-300 bg-white text-slate-700`}>← Back to Selection</button></div>
  {message&&<div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{message}</div>}
  <form onSubmit={save} className="rounded-xl border-2 border-slate-700 bg-white p-5 shadow-sm">
   <h2 className="mb-4 text-lg font-bold text-slate-900">Student Information</h2>
   <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{fields.map(([k,label])=><label key={k} className="space-y-1"><span className="block text-sm font-bold text-slate-800">{label}</span>{k==="batch"?<select className={input} value={record[k]??""} onChange={e=>set(k,e.target.value)}><option value="">Select batch</option>{batchOptions.map(v=><option key={v}>{v}</option>)}</select>:k==="districtName"?<select className={input} value={record[k]??""} onChange={e=>set(k,e.target.value)}><option value="">Select district</option>{districtOptions.map(v=><option key={v}>{v}</option>)}</select>:k==="admissionYear"?<select className={input} value={record[k]??""} onChange={e=>set(k,e.target.value)}><option value="">Select year</option>{admissionYearOptions.map(v=><option key={v}>{v}</option>)}</select>:k==="collegeType"?<div className="space-y-2"><select className={input} value={collegeTypeOptions.includes(record[k])?record[k]:(record[k]?"Other":"")} onChange={e=>set(k,e.target.value)}><option value="">Select college type</option>{collegeTypeOptions.map(v=><option key={v}>{v}</option>)}</select>{(record[k]==="Other" || (!collegeTypeOptions.includes(record[k])&&record[k]!==""))&&<input className={input} value={record[k]==="Other"?"":(collegeTypeOptions.includes(record[k])?"":record[k]??"")} onChange={e=>set(k,e.target.value)} placeholder="Enter college type"/>}</div>:<input className={input} value={record[k]??""} onChange={e=>set(k,e.target.value)}/>}</label>)}
   <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-dashed border-slate-400 p-4 space-y-3">
    <label className="block text-sm font-bold text-slate-800">Student Photo (max 5 MB)</label>
    <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="text-sm" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>=5*1024*1024){setMessage("Photo must be below 5 MB.");e.target.value="";return;}setPhotoFile(file);setPhotoPreview(URL.createObjectURL(file));setRemovePhoto(false);}}/>
    {photoPreview&&<div className="flex items-start gap-3"><img src={photoPreview} alt="Student preview" className="h-28 w-28 rounded-lg border object-cover"/><button type="button" onClick={()=>{setPhotoFile(null);setPhotoPreview("");setRemovePhoto(true);}} className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">Remove Photo</button></div>}
   </div>
   <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold"><input type="checkbox" checked={!!record.placementDone} onChange={e=>set("placementDone",e.target.checked)}/> Placement Done</label></div>
   <div className="mt-6 flex flex-wrap gap-3"><button disabled={saving} className={`${btn} bg-blue-600 text-white`}>{saving?"Saving...":"Save Changes"}</button><button type="button" onClick={()=>navigate("/super100/selection")} className={`${btn} bg-slate-100 text-slate-700`}>Cancel</button></div>
  </form>
  <section className="rounded-xl border-2 border-slate-700 bg-white p-5 shadow-sm">
   <h2 className="mb-4 text-lg font-bold text-slate-900">Calling Log</h2>
   <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
    <label className="space-y-1"><span className="block text-sm font-bold">Calling Status</span><select className={input} value={callStatus} onChange={e=>{setCallStatus(e.target.value);setCallSubStatus("");}}><option value="">Select status</option><option>Connected</option><option>Not Connected</option></select></label>
    <label className="space-y-1"><span className="block text-sm font-bold">Call Result</span><select className={input} value={callSubStatus} onChange={e=>setCallSubStatus(e.target.value)} disabled={!callStatus}><option value="">Select result</option>{(callStatus==="Connected"?["Detail Updated","Other"]:callStatus==="Not Connected"?["Call Not Picked","Wrong Number"]:[]).map(v=><option key={v}>{v}</option>)}</select></label>
    <label className="space-y-1 md:col-span-1"><span className="block text-sm font-bold">Notes</span><input className={input} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Add calling notes"/></label>
   </div>
   <button type="button" disabled={saving} onClick={saveCall} className={`${btn} mt-4 bg-emerald-600 text-white`}>Save Calling Log</button>
   <div className="mt-5 space-y-2"><h3 className="font-bold text-slate-900">Previous Calls</h3>{(record.callingLogs||[]).length===0?<p className="text-sm text-slate-500">No calling history yet.</p>:[...(record.callingLogs||[])].reverse().map((log,i)=><div key={i} className="rounded-lg border border-slate-200 p-3 text-sm"><div className="font-semibold">{log.callingStatus} · {log.callingSubStatus}</div><div className="text-slate-600">{log.notes||"No notes"} · {log.calledAt?new Date(log.calledAt).toLocaleString():""}</div></div>)}</div>
  </section>
 </div>;
}
