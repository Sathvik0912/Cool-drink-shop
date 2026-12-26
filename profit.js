async function loadProfitMargin(){

const body=document.getElementById("profitMarginBody");

try{

/* =========================================================
   LOAD BUY DATA
========================================================= */

const br=await fetch(
"/api/buys",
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

const buyResponseText=await br.text();

let buys;

try{

buys=JSON.parse(buyResponseText);

}catch(e){

console.error(
"PROFIT BUY JSON ERROR:",
buyResponseText
);

return;

}

if(!br.ok){

console.error(
"PROFIT BUY DATA ERROR:",
buys
);

return;

}


/* =========================================================
   LOAD SALES DATA
========================================================= */

const sr=await fetch(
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

const salesResponseText=await sr.text();

let sales;

try{

sales=JSON.parse(salesResponseText);

}catch(e){

console.error(
"PROFIT SALES JSON ERROR:",
salesResponseText
);

return;

}

if(!sr.ok){

console.error(
"PROFIT SALES DATA ERROR:",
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
   BUILD PROFIT DATA
========================================================= */

const data={};

buys.forEach(b=>{

const key=
b.product_name+
"||"+
b.unit;

if(!data[key]){

data[key]={
product:b.product_name,
unit:b.unit,
unitsBought:0,
buyCost:0,
unitsSold:0,
revenue:0
};

}

data[key].unitsBought+=
Number(b.quantity)||0;

data[key].buyCost+=
Number(b.total_cost)||0;

});


sales.forEach(s=>{

const key=
s.item_name+
"||"+
(s.unit||"");

if(!data[key]){

data[key]={
product:s.item_name,
unit:s.unit||"-",
unitsBought:0,
buyCost:0,
unitsSold:0,
revenue:0
};

}

data[key].unitsSold+=
Number(s.quantity)||0;

data[key].revenue+=
Number(s.cost)||0;

});


/* =========================================================
   DISPLAY
========================================================= */

body.innerHTML="";

const values=
Object.values(data)
.filter(p=>p.unitsSold>0);

if(!values.length){

body.innerHTML=
"<tr><td colspan='8'>No profit data available for selected dates.</td></tr>";

return;

}

values.sort(
(a,b)=>
a.product.localeCompare(b.product)
);

values.forEach(p=>{

const avg=
p.unitsBought>0
?
p.buyCost/p.unitsBought
:
0;

const costOfSold=
avg*p.unitsSold;

const profit=
p.revenue-costOfSold;

const pct=
costOfSold>0
?
(profit/costOfSold)*100
:
0;

const row=
document.createElement("tr");

[
p.product,
p.unit,
p.unitsBought,
"₹"+p.buyCost.toFixed(2),
p.unitsSold,
"₹"+p.revenue.toFixed(2),
"₹"+profit.toFixed(2),
pct.toFixed(2)+"%"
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
"PROFIT PERCENTAGE ERROR:",
e
);

}

}