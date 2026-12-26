async function loadTotalSold(){

const body=document.getElementById("totalSoldBody");

try{

const r=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"load"
})
}
);

const responseText=await r.text();

let sales;

try{

sales=JSON.parse(responseText);

}catch(e){

console.error(
"TOTAL SOLD JSON ERROR:",
responseText
);

return;

}

if(!r.ok){

console.error(
"TOTAL SOLD LOAD ERROR:",
sales
);

return;

}


/* =========================================================
   DATE FILTER
========================================================= */

if(!salesAllTime){

const fromElement=
document.getElementById("filterFromDate");

const toElement=
document.getElementById("filterToDate");

const from=
fromElement?fromElement.value:"";

const to=
toElement?toElement.value:"";

sales=sales.filter(s=>{

if(
from &&
s.sold_date<from
){

return false;

}

if(
to &&
s.sold_date>to
){

return false;

}

return true;

});

}


/* =========================================================
   CALCULATE TOTALS
========================================================= */

const totals={};

sales.forEach(s=>{

const key=
s.item_name+
"||"+
(s.unit||"-");

if(!totals[key]){

totals[key]={
product:s.item_name,
unit:s.unit||"-",
quantity:0,
totalCost:0
};

}

totals[key].quantity+=
Number(s.quantity)||0;

totals[key].totalCost+=
Number(s.cost)||0;

});


/* =========================================================
   DISPLAY
========================================================= */

body.innerHTML="";

const values=
Object.values(totals);

if(!values.length){

body.innerHTML=
"<tr><td colspan='4'>No sales found for selected dates.</td></tr>";

return;

}

values.sort(
(a,b)=>
a.product.localeCompare(b.product)
);

values.forEach(t=>{

const row=
document.createElement("tr");

[
t.product,
t.unit,
t.quantity,
"₹"+t.totalCost.toFixed(2)
].forEach(v=>{

const c=
document.createElement("td");

c.textContent=v;

row.appendChild(c);

});

body.appendChild(row);

});

}catch(e){

console.error(
"TOTAL SOLD ERROR:",
e
);

}

}