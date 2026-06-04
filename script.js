function showMsg(){
alert("Hello ZamZone!");
}

function login(){
let u=document.getElementById('user').value;
let p=document.getElementById('pass').value;

if(u==="admin" && p==="1234"){
document.getElementById('msg').innerText="Амжилттай нэвтэрлээ";
}else{
document.getElementById('msg').innerText="Алдаа";
}
}
