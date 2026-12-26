async function loadTotalBuy(){

const body=
document.getElementById("totalBuyBody");

try{

/* =========================
   LOAD BUYS
========================= */

const from=
document.getElementById("buyFromDate")?.value || "";

const to=
document.getElementById("buyToDate")?.value || "";


const r=
await fetch(
"/api/buys",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"load",
from:from,
to:to,
allTime:buyAllTime
})
}
);


const buys=
await r.json();


if(!r.ok){

console.error(
"TOTAL BUY LOAD ERROR:",
buys
);

return;

}


/* =========================
   APPLY DATE FILTER
========================= */

let filteredBuys=buys;


if(!buyAllTime){

filteredBuys=
buys.filter(b=>{

if(
from &&
b.buy_date<from
){

return false;

}

if(
to &&
b.buy_date>to
){

return false;

}

return true;

});

}


/* =========================
   TOTALS
========================= */

const totals={};


/* =========================
   NORMAL BUYS ONLY
========================= */

filteredBuys.forEach(b=>{

const key=
b.product_name+
"||"+
(b.unit||"-");


if(!totals[key]){

totals[key]={

product:
b.product_name,

unit:
b.unit||"-",

quantity:0,

totalCost:0

};

}


totals[key].quantity+=
Number(b.quantity)||0;

totals[key].totalCost+=
Number(b.total_cost)||0;

});


/* =========================
   DISPLAY
========================= */

body.innerHTML="";


const values=
Object.values(totals);


if(!values.length){

return body.innerHTML=
"<tr><td colspan='4'>No purchases found for selected dates.</td></tr>";

}


values.sort((a,b)=>
a.product.localeCompare(b.product)
);


values.forEach(t=>{

const row=
document.createElement("tr");


[
t.product,
t.unit,
t.quantity,
"₹"+
t.totalCost.toFixed(2)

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
"TOTAL BOUGHT ERROR:",
e
);

}

}