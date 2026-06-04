export default function Page(){
return (
<div style={{padding:24,background:'#0f172a',minHeight:'100vh',color:'white'}}>
<h1>Zam Zone ERP</h1>
<div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:12}}>
{['Total Jobs','Approved IPC','Progress %','Projects','Road KM'].map(x=>
<div key={x} style={{border:'1px solid #334155',padding:16,borderRadius:12}}>{x}</div>)}
</div>
<h2 style={{marginTop:20}}>Modules</h2>
<ul>
<li>Project Management</li>
<li>AШХ Workflow</li>
<li>IPC Payment System</li>
<li>Engineering & Lab Records</li>
<li>GIS Map</li>
<li>Documents</li>
<li>Notifications</li>
<li>Users & Roles</li>
</ul>
</div>
)}