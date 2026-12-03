import { useCallback, useEffect, useMemo, useState } from "react";
import { createInventory, deleteInventory, listInventory, updateInventory, uploadInventoryInvoice, getInventoryInvoiceUrl } from "../services/inventory.service";

const configs = {
  categories: { title:"Inventory Categories", subtitle:"Manage broad asset classifications.", fields:[["name","Category Name","text",true],["code","Category Code","text",true],["description","Description","textarea",false],["isActive","Active","checkbox",false]] },
  items: { title:"Inventory Items", subtitle:"Manage item and model master records.", fields:[["categoryId","Category","category",true],["name","Item Name","text",true],["brand","Brand","text",false],["modelNumber","Model Number","text",false],["trackingType","Tracking Type","tracking",true],["unitOfMeasurement","Unit of Measurement","text",false],["description","Description","textarea",false],["isActive","Active","checkbox",false]] },
  templates: { title:"Specification Templates", subtitle:"Define dynamic specification fields for each item.", fields:[["itemId","Item","item",true],["fields","Specification Fields","specfields",true],["isActive","Active","checkbox",false]] },
  batches: { title:"Purchase Batches", subtitle:"Store common purchase details and link assets to a purchase batch.", fields:[["purchaseDate","Purchase Date","date",true],["vendorName","Vendor Name","text",true],["invoiceNumber","Invoice Number","text",false],["invoiceUrl","Invoice Document URL","text",false],["totalQuantity","Total Quantity","number",true],["totalPurchaseAmount","Total Purchase Amount (₹)","number",false],["remarks","Remarks","textarea",false]] },
  assets: { title:"Asset Register", subtitle:"Register and maintain an individual record for each physical asset.", fields:[["categoryId","Asset Category","category",true],["itemId","Asset Name / Item","item",true],["batchId","Purchase Batch","batch",false],["brand","Brand","text",false],["modelNumber","Model Number","text",false],["serialNumber","Serial Number","text",false],["description","Description","textarea",false],["purchaseDate","Purchase Date","date",true],["vendorName","Vendor Name","text",false],["invoiceNumber","Invoice Number","text",false],["invoiceFile","Upload Invoice (PDF / Image, max 10 MB)","file",false],["purchaseCost","Purchase Cost (₹)","number",true],["warrantyPeriodMonths","Warranty Period (Months)","number",false],["specifications","Specifications","dynamic",false],["photographUrl","Asset Photograph URL","text",false],["providedBy","Provided By","providedBy",true],["initialCondition","Initial Condition","condition",true],["conditionRemarks","Condition Remarks","textarea",false]] },
};
const blank = (fields) => Object.fromEntries(fields.map(([key,,type]) => [key, type==="checkbox" ? true : type==="specfields" ? "[]" : type==="dynamic" ? "{}" : ""]));
const idOf = (v) => v?._id || v || "";
export default function InventoryManagementPage({ kind }) {
  const config = configs[kind];
  const [rows,setRows] = useState([]), [categories,setCategories] = useState([]), [items,setItems] = useState([]), [batches,setBatches] = useState([]);
  const [form,setForm] = useState(() => blank(config.fields)), [editing,setEditing] = useState(null);
  const [loading,setLoading] = useState(true), [saving,setSaving] = useState(false), [error,setError] = useState(""), [showForm,setShowForm] = useState(false);
  const [templateFields,setTemplateFields] = useState([]);
  const [builderFields,setBuilderFields] = useState([]);
  const [invoiceFile,setInvoiceFile] = useState(null);
  const [invoiceUploading,setInvoiceUploading] = useState(false);
  const [invoiceName,setInvoiceName] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [main,cat,item,batch] = await Promise.all([
        listInventory(kind), kind!=="categories" ? listInventory("categories") : Promise.resolve({data:{data:[]}}),
        ["templates","assets"].includes(kind) ? listInventory("items") : Promise.resolve({data:{data:[]}}),
        kind==="assets" ? listInventory("batches") : Promise.resolve({data:{data:[]}})
      ]);
      setRows(Array.isArray(main.data?.data)?main.data.data:[]);
      setCategories(Array.isArray(cat.data?.data)?cat.data.data:[]);
      setItems(Array.isArray(item.data?.data)?item.data.data:[]);
      setBatches(Array.isArray(batch.data?.data)?batch.data.data:[]);
    } catch(e) { setError(e.response?.data?.message || "Unable to load inventory records."); }
    finally { setLoading(false); }
  },[kind]);
  useEffect(()=>{load();},[load]);
  useEffect(()=>{
    if(kind==="assets" && form.itemId) {
      listInventory("templates",{itemId:form.itemId}).then(r=>{
        const all=Array.isArray(r.data?.data)?r.data.data:[];
        setTemplateFields(all.find(t=>idOf(t.itemId)===form.itemId && t.isActive!==false)?.fields || []);
      }).catch(()=>setTemplateFields([]));
    } else setTemplateFields([]);
  },[kind,form.itemId]);
  const openNew=()=>{setEditing(null);setForm(blank(config.fields));setBuilderFields([{name:"",key:"",type:"text",options:[],required:false}]);setInvoiceFile(null);setInvoiceName("");setShowForm(true);setError("");};
  const openEdit=(row)=>{setEditing(row._id);const next=blank(config.fields);config.fields.forEach(([key,,type])=>{if(row[key]!==undefined) next[key]=type==="checkbox"?!!row[key]:type==="category"||type==="item"||type==="batch"?idOf(row[key]):type==="specfields"?JSON.stringify(row[key]||[],null,2):type==="dynamic"?JSON.stringify(row[key]||{},null,2):row[key]??"";});setForm(next);setBuilderFields(kind==="templates"?(row.fields||[]).map(f=>({...f,options:f.options||[]})):[{name:"",key:"",type:"text",options:[],required:false}]);setInvoiceFile(null);setInvoiceName(row.invoiceUrl?"Invoice already uploaded":"");setShowForm(true);};
  const change=(key,value)=>setForm(old=>({...old,[key]:value}));
  const save=async(e)=>{
    e.preventDefault();setSaving(true);setError("");
    try {
      const payload={...form};
      if(kind==="templates") payload.fields=builderFields.filter(f=>f.name.trim()&&f.key.trim()).map(f=>({...f,options:f.type==="select"?f.options.filter(Boolean):[]}));
      if(kind==="assets" && invoiceFile){setInvoiceUploading(true);const uploaded=await uploadInventoryInvoice(invoiceFile);payload.invoiceKey=uploaded.data?.data?.invoiceKey;payload.invoiceUrl=uploaded.data?.data?.invoiceUrl;setInvoiceUploading(false);}
      delete payload.invoiceFile;
      config.fields.forEach(([key,,type])=>{
        if(type==="number") payload[key]=payload[key]===""?0:Number(payload[key]);
        if(["category","item","batch"].includes(type) && !payload[key]) payload[key]=null;
        if(type==="specfields") payload[key]=payload.fields||[];
        if(type==="dynamic") { try {payload[key]=JSON.parse(payload[key]||"{}");} catch {throw new Error(`Invalid data in ${key}`);} }
        if(type==="file") delete payload[key];
        if(type==="checkbox") payload[key]=!!payload[key];
      });
      if(editing) await updateInventory(kind,editing,payload); else await createInventory(kind,payload);
      setShowForm(false);setEditing(null);await load();
    } catch(e){setError(e.response?.data?.message||e.message||"Unable to save record.");}
    finally{setInvoiceUploading(false);setSaving(false);}
  };
  const remove=async(row)=>{if(!window.confirm("Delete this record?"))return;try{await deleteInventory(kind,row._id);await load();}catch(e){setError(e.response?.data?.message||"Unable to delete record.");}};
  const itemOptions=useMemo(()=>items.filter(i=>!form.categoryId||idOf(i.categoryId)===form.categoryId),[items,form.categoryId]);
  const display=(row,key)=>{const v=row[key];if(v&&typeof v==="object")return v.name||v.batchId||v.assetId||v._id||"-";if(key==="isActive")return v===false?"Inactive":"Active";return v||"-";};
  return <div className="min-h-full space-y-5 p-4 sm:p-6 lg:p-8">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-wider text-indigo-600">Administrations / Region Inventory</p><h1 className="mt-1 text-2xl font-black text-slate-900">{config.title}</h1><p className="mt-1 text-sm text-slate-500">{config.subtitle}</p></div><button onClick={openNew} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white">+ Add New</button></div>
    {error&&<div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    {showForm&&<form onSubmit={save} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between"><h2 className="font-black text-slate-900">{editing?"Edit":"Add"} {config.title.replace(/s$/,"")}</h2><button type="button" onClick={()=>setShowForm(false)} className="text-sm text-slate-500">Close</button></div>
      <div className="grid gap-4 md:grid-cols-2">
        {config.fields.map(([key,label,type,required])=>{
          if(type==="dynamic" && kind==="assets" && !form.itemId)return null;
          let input;
          if(type==="category") input=<select required={required} value={form[key]||""} onChange={e=>{change(key,e.target.value);if(kind==="assets")change("itemId","");}} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"><option value="">Select category</option>{categories.map(x=><option key={x._id} value={x._id}>{x.name}</option>)}</select>;
          else if(type==="item") input=<select required={required} value={form[key]||""} onChange={e=>change(key,e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"><option value="">Select item</option>{itemOptions.map(x=><option key={x._id} value={x._id}>{x.name}{x.brand?` · ${x.brand}`:""}{x.modelNumber?` · ${x.modelNumber}`:""}</option>)}</select>;
          else if(type==="batch") input=<select value={form[key]||""} onChange={e=>change(key,e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"><option value="">No batch linked</option>{batches.map(x=><option key={x._id} value={x._id}>{x.batchId} · {x.vendorName}</option>)}</select>;
          else if(type==="tracking") input=<select required value={form[key]||"INDIVIDUAL"} onChange={e=>change(key,e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"><option value="INDIVIDUAL">Individual Asset</option><option value="QUANTITY">Quantity Based</option></select>;
          else if(type==="condition") input=<select required value={form[key]||"New"} onChange={e=>change(key,e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm">{["New","Good","Fair","Damaged"].map(x=><option key={x}>{x}</option>)}</select>;
          else if(type==="checkbox") input=<input type="checkbox" checked={!!form[key]} onChange={e=>change(key,e.target.checked)} className="h-4 w-4"/>;
          else if(type==="specfields") input=<div className="mt-2 space-y-3 rounded-xl border border-slate-200 p-3 md:col-span-2">{builderFields.map((field,index)=><div key={index} className="grid gap-2 rounded-lg bg-slate-50 p-3 md:grid-cols-2"><label>Field Name<input required value={field.name} onChange={e=>setBuilderFields(old=>old.map((f,i)=>i===index?{...f,name:e.target.value,key:f.key||e.target.value.replace(/[^a-zA-Z0-9]+(.)/g,(_,c)=>c.toUpperCase()).replace(/[^a-zA-Z0-9]/g,"").replace(/^./,c=>c.toLowerCase())}:f))} className="mt-1 w-full rounded-lg border p-2" placeholder="Processor"/></label><label>Field Key<input required value={field.key} onChange={e=>setBuilderFields(old=>old.map((f,i)=>i===index?{...f,key:e.target.value.replace(/[^a-zA-Z0-9]/g,"")}:f))} className="mt-1 w-full rounded-lg border p-2" placeholder="processor"/></label><label>Field Type<select value={field.type} onChange={e=>setBuilderFields(old=>old.map((f,i)=>i===index?{...f,type:e.target.value,options:e.target.value==="select"?(f.options||[]):[]}:f))} className="mt-1 w-full rounded-lg border p-2"><option value="text">Text</option><option value="number">Number</option><option value="select">Dropdown</option><option value="textarea">Textarea</option><option value="date">Date</option><option value="boolean">Yes / No</option></select></label>{field.type==="select"&&<label>Dropdown Options (comma separated)<input value={(field.options||[]).join(", ")} onChange={e=>setBuilderFields(old=>old.map((f,i)=>i===index?{...f,options:e.target.value.split(",").map(x=>x.trim()).filter(Boolean)}:f))} className="mt-1 w-full rounded-lg border p-2" placeholder="4 GB, 8 GB, 16 GB"/></label>}<label className="flex items-center gap-2"><input type="checkbox" checked={!!field.required} onChange={e=>setBuilderFields(old=>old.map((f,i)=>i===index?{...f,required:e.target.checked}:f))}/> Required field</label><div className="flex items-end justify-end"><button type="button" onClick={()=>setBuilderFields(old=>old.filter((_,i)=>i!==index))} className="text-sm font-semibold text-rose-600">Remove field</button></div></div>)}<button type="button" onClick={()=>setBuilderFields(old=>[...old,{name:"",key:"",type:"text",options:[],required:false}])} className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-bold text-indigo-700">+ Add Specification Field</button></div>;
          else if(type==="providedBy") input=<select required={required} value={form[key]||"VFT"} onChange={e=>change(key,e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm">{["VFT","School","Department","HDFC","DSE"].map(x=><option key={x}>{x}</option>)}</select>;
          else if(type==="file") input=<div className="mt-1 space-y-1"><input type="file" accept=".pdf,image/*,application/pdf" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>10*1024*1024){setError("Invoice file must be 10 MB or smaller.");e.target.value="";return;}if(f.type!=="application/pdf"&&!f.type.startsWith("image/")){setError("Only PDF or image invoices are allowed.");e.target.value="";return;}setError("");setInvoiceFile(f);setInvoiceName(f.name);}} className="w-full rounded-xl border border-slate-300 p-2 text-sm"/><p className="text-xs text-slate-500">PDF or image · Maximum 10 MB. {invoiceName}</p></div>;
          else if(type==="dynamic") input=<div className="mt-1 space-y-2 rounded-xl border border-slate-200 p-3">{templateFields.length ? templateFields.map(field=><label key={field.key} className="block text-xs font-semibold text-slate-600">{field.name}{field.required?" *":""}{field.type==="select"?<select required={field.required} value={(()=>{try{return JSON.parse(form[key]||"{}")[field.key]||""}catch{return ""}})()} onChange={e=>{let values={};try{values=JSON.parse(form[key]||"{}")}catch{}change(key,JSON.stringify({...values,[field.key]:e.target.value}));}} className="mt-1 w-full rounded-lg border p-2 text-sm"><option value="">Select</option>{(field.options||[]).map(option=><option key={option}>{option}</option>)}</select>:field.type==="boolean"?<input type="checkbox" checked={!!(()=>{try{return JSON.parse(form[key]||"{}")[field.key]}catch{return false}})()} onChange={e=>{let values={};try{values=JSON.parse(form[key]||"{}")}catch{}change(key,JSON.stringify({...values,[field.key]:e.target.checked}));}} className="mt-2 h-4 w-4"/>:field.type==="textarea"?<textarea required={field.required} value={(()=>{try{return JSON.parse(form[key]||"{}")[field.key]||""}catch{return ""}})()} onChange={e=>{let values={};try{values=JSON.parse(form[key]||"{}")}catch{}change(key,JSON.stringify({...values,[field.key]:e.target.value}));}} className="mt-1 w-full rounded-lg border p-2 text-sm"/>:<input required={field.required} type={field.type==="number"?"number":field.type==="date"?"date":"text"} value={(()=>{try{return JSON.parse(form[key]||"{}")[field.key]??""}catch{return ""}})()} onChange={e=>{let values={};try{values=JSON.parse(form[key]||"{}")}catch{}change(key,JSON.stringify({...values,[field.key]:e.target.value}));}} className="mt-1 w-full rounded-lg border p-2 text-sm"/>}</label>):<p className="text-xs text-slate-500">No active specification template is configured for this item.</p>}</div>;
          else if(type==="textarea") input=<textarea rows={3} value={form[key]||""} onChange={e=>change(key,e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"/>;
          else input=<input required={required} type={type==="number"?"number":type==="date"?"date":"text"} min={type==="number"?"0":undefined} value={form[key]??""} onChange={e=>change(key,e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"/>;
          return <label key={key} className="block text-xs font-bold text-slate-600">{label}{required?" *":""}<div>{input}</div></label>;
        })}
      </div>
      {kind==="assets"&&templateFields.length>0&&<div className="rounded-xl bg-indigo-50 p-3 text-xs text-indigo-800">Specification template linked: {templateFields.map(f=>f.name).join(", ")}. Fill in the fields above.</div>}
      <div className="flex justify-end gap-2"><button type="button" onClick={()=>setShowForm(false)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button><button disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{saving?"Saving...":"Save Record"}</button></div>
    </form>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {loading?<div className="p-10 text-center text-sm text-slate-500">Loading records...</div>:!rows.length?<div className="p-10 text-center text-sm text-slate-500">No records found. Click Add New to create the first record.</div>:<div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">#</th>{(kind==="categories"?["name","code","description","isActive"]:kind==="items"?["name","categoryId","brand","modelNumber","trackingType","isActive"]:kind==="templates"?["itemId","fields","isActive"]:kind==="batches"?["batchId","purchaseDate","vendorName","totalQuantity","totalPurchaseAmount"]:["assetId","itemId","serialNumber","purchaseDate","purchaseCost","status"]).map(k=><th key={k} className="px-4 py-3">{k.replace(/([A-Z])/g," $1")}</th>)}<th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map((row,index)=><tr key={row._id}><td className="px-4 py-3">{index+1}</td>{(kind==="categories"?["name","code","description","isActive"]:kind==="items"?["name","categoryId","brand","modelNumber","trackingType","isActive"]:kind==="templates"?["itemId","fields","isActive"]:kind==="batches"?["batchId","purchaseDate","vendorName","totalQuantity","totalPurchaseAmount"]:["assetId","itemId","serialNumber","purchaseDate","purchaseCost","status"]).map(k=><td key={k} className="max-w-[220px] truncate px-4 py-3">{k==="fields"?`${row.fields?.length||0} fields`:display(row,k)}</td>)}<td className="whitespace-nowrap px-4 py-3"><button onClick={()=>openEdit(row)} className="mr-3 font-semibold text-indigo-600">Edit</button>{kind==="assets"&&row.invoiceKey&&<button onClick={async()=>{try{const r=await getInventoryInvoiceUrl(row._id);window.open(r.data?.data?.url,"_blank","noopener,noreferrer");}catch(e){setError(e.response?.data?.message||"Unable to open invoice.");}}} className="mr-3 font-semibold text-emerald-600">View Invoice</button>}<button onClick={()=>remove(row)} className="font-semibold text-rose-600">Delete</button></td></tr>)}</tbody></table></div>}
    </section>
  </div>;
}
