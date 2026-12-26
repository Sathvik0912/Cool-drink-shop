
async function toggleAddSale() {
    const f = document.getElementById("addSaleForm");

    if (f.style.display === "block") {
        closeAddSale();
    } else {
        const product = document.getElementById("saleProduct");
        const unit = document.getElementById("saleUnit");
        const quantity = document.getElementById("saleQuantity");
        const cost = document.getElementById("saleCost");
        const soldTo = document.getElementById("soldTo");
        const manualCost = document.getElementById("manualSaleCost");

        if (product) product.value = "";
        if (unit) unit.value = "";
        if (quantity) quantity.value = "";

        if (cost) {
            cost.value = "";
            cost.placeholder = "";
            cost.disabled = true;
        }

        if (soldTo) soldTo.value = "";
        if (manualCost) manualCost.checked = false;

        openModal("addSaleForm");

        await loadSaleProducts();
        await loadSaleUnits("", "saleUnit");

        // Select the global unit by default, if available.
        const defaultUnit = String(globalUnit || "").trim();

        if (
            unit &&
            defaultUnit &&
            Array.from(unit.options).some(
                option => option.value === defaultUnit
            )
        ) {
            unit.value = defaultUnit;
        } else if (unit) {
            // Keep the existing "Select Unit" option selected.
            unit.value = "";
        }

        if (product) product.focus();
    }
}


function closeAddSale() {
    const product = document.getElementById("saleProduct");
    const unit = document.getElementById("saleUnit");
    const quantity = document.getElementById("saleQuantity");
    const cost = document.getElementById("saleCost");
    const soldTo = document.getElementById("soldTo");
    const manualCost = document.getElementById("manualSaleCost");

    if (product) product.value = "";
    if (unit) unit.value = "";
    if (quantity) quantity.value = "";
    if (cost) {
        cost.value = "";
        cost.placeholder = "";
        cost.disabled = true;
    }
    if (soldTo) soldTo.value = "";
    if (manualCost) manualCost.checked = false;

    closeModal("addSaleForm");
}

function closeAddSale(){

closeModal("addSaleForm");

}



/* =========================================================
   LOAD SALE PRODUCTS
========================================================= */


async function loadSaleProducts(){

const selects=[
document.getElementById("saleProduct"),
document.getElementById("editSaleProduct")
];

try{

const r=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"loadProducts"
})
}
);

const products=await r.json();

if(!r.ok){

console.error(
"SALE PRODUCTS ERROR:",
products
);

return;

}

selects.forEach(s=>{

if(!s)return;

const old=s.value;

s.innerHTML=
"<option value=''>Select Product</option>";

products.forEach(p=>{

const o=document.createElement("option");

o.value=p.name;
o.textContent=p.name;

s.appendChild(o);

});

if(old){

s.value=old;

}

});

/* =========================================================
   REFRESH GLOBAL UNIT DROPDOWNS
========================================================= */

if(typeof loadSaleUnits==="function"){

await loadSaleUnits(
"",
"saleUnit"
);

await loadSaleUnits(
"",
"editSaleUnit"
);

}

}catch(e){

console.error(
"SALE PRODUCTS ERROR:",
e
);

}

}


/* =========================================================
   GET PRODUCT + UNIT COST
========================================================= */

async function getSiteProductCost(productName, unit){


if(!productName || !unit){
    return null;
}

try{
    const r = await fetch("/api/sales", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action: "getUnitCost",
            product_name: productName,
            unit: unit
        })
    });

    const data = await r.json();

    if(!r.ok){
        console.error("PRODUCT UNIT COST ERROR:", data);
        return null;
    }

    if(!Array.isArray(data) || !data.length){
        return null;
    }

    const rawCost = data[0].cost;

    if(
        rawCost === null ||
        rawCost === undefined ||
        String(rawCost).trim() === ""
    ){
        return null;
    }

    const cost = Number(rawCost);

    return Number.isFinite(cost) && cost >= 0
        ? cost
        : null;

}catch(e){
    console.error("PRODUCT UNIT COST ERROR:", e);
    return null;
}


}



/* =========================================================
   LOAD SALE UNITS
   GLOBAL UNITS
========================================================= */

async function loadSaleUnits(productName,selectId){

const select=
document.getElementById(selectId);

if(!select){

return;

}

try{

const oldUnit=select.value;

const r=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"loadUnits"
})
}
);

const data=await r.json();

if(!r.ok){

console.error(
"LOAD SALE UNITS ERROR:",
data
);

return;

}

const units=[];


/* BUILD UNIQUE GLOBAL UNIT LIST */

data.forEach(row=>{

const unit=
(row.unit||"").trim();

if(
unit &&
!units.includes(unit)
){

units.push(unit);

}

});


/* CLEAR DROPDOWN */

select.innerHTML="";


const defaultOption=
document.createElement("option");

defaultOption.value="";
defaultOption.textContent=
"Select Unit";

select.appendChild(
defaultOption
);


/* ADD ALL GLOBAL UNITS */

units.forEach(unit=>{

const option=
document.createElement("option");

option.value=unit;
option.textContent=unit;

select.appendChild(option);

});


/*
   RESTORE PREVIOUS UNIT
*/
if(
    oldUnit &&
    units.includes(oldUnit)
){

    select.value=oldUnit;

}

}catch(e){

console.error(
"LOAD SALE UNITS ERROR:",
e
);

}

}

/* =========================================================
   MANUAL SALE COST
========================================================= */

function toggleEditManualSaleCost(){

const checkbox=
document.getElementById("editManualSaleCost");

const costInput=
document.getElementById("editSaleCost");

if(!checkbox||!costInput){

return;

}

if(checkbox.checked){

costInput.disabled=false;

}else{

costInput.disabled=true;

editSaleProductChanged();

}

}


function toggleManualSaleCost(){

const checkbox=
document.getElementById("manualSaleCost");

const costInput=
document.getElementById("saleCost");

if(!checkbox||!costInput){

return;

}

if(checkbox.checked){

costInput.disabled=false;
costInput.focus();

}else{

costInput.disabled=true;

saleProductChanged();

}

}


/* =========================================================
   EDIT SALE PRODUCT + UNIT COST
========================================================= */

async function editSaleProductChanged(){


const product = document.getElementById("editSaleProduct").value;
const unit = document.getElementById("editSaleUnit").value;
const checkbox = document.getElementById("editManualSaleCost");
const costInput = document.getElementById("editSaleCost");

if(!product || !unit){
    costInput.value = "";
    costInput.placeholder = "";
    return;
}

if(checkbox && checkbox.checked){
    return;
}

const cost = await getSiteProductCost(product, unit);

if(cost === null){
    costInput.value = "";
    costInput.placeholder = "Unavailable";
    return;
}

costInput.placeholder = "";
costInput.value = (cost * quantity).toFixed(2);
const quantity =
    Number(document.getElementById("editSaleQuantity").value) || 0;

costInput.value = (cost * quantity).toFixed(2);


}



function editSaleQuantityChanged(){

const product=
document.getElementById("editSaleProduct").value;

const unit=
document.getElementById("editSaleUnit").value;

const checkbox=
document.getElementById("editManualSaleCost");

if(!product||!unit){

return;

}

if(checkbox&&checkbox.checked){

return;

}

editSaleProductChanged();

}


/* =========================================================
   SALE PRODUCT + UNIT COST
========================================================= */

async function saleProductChanged(){


const product = document.getElementById("saleProduct").value;
const unit = document.getElementById("saleUnit").value;
const quantityInput = document.getElementById("saleQuantity");
const costInput = document.getElementById("saleCost");
const checkbox = document.getElementById("manualSaleCost");

if(!product || !unit){
    costInput.value = "";
    costInput.placeholder = "";
    return;
}

if(checkbox && checkbox.checked){
    return;
}

const cost = await getSiteProductCost(product, unit);

if(cost === null){
    costInput.value = "";
    costInput.placeholder = "Unavailable";
    return;
}

costInput.placeholder = "";

const quantity = Number(quantityInput.value) || 0;
costInput.value = (cost * quantity).toFixed(2);


}



function saleQuantityChanged(){

const product=
document.getElementById("saleProduct").value;

const unit=
document.getElementById("saleUnit").value;

const checkbox=
document.getElementById("manualSaleCost");

if(!product||!unit){

return;

}

if(checkbox&&checkbox.checked){

return;

}

saleProductChanged();

}


/* =========================================================
   ADD SALE
========================================================= */


async function addSale() {
    const itemName = document.getElementById("saleProduct").value;
    const unit = document.getElementById("saleUnit").value;
    const quantity = Number(
        document.getElementById("saleQuantity").value
    );
    const cost = Number(
        document.getElementById("saleCost").value
    );
    const soldTo = document.getElementById("soldTo").value.trim();

    if (
        !itemName ||
        !unit ||
        quantity <= 0 ||
        !Number.isFinite(quantity) ||
        !Number.isFinite(cost) ||
        cost < 0
    ) {
        return showMessage(
            "Please fill all sale details correctly."
        );
    }

    try {
        // CHECK PRODUCT UNIT COST AVAILABILITY
        const unitCost = await getSiteProductCost(itemName, unit);

        if (unitCost === null) {
            return showMessage(
                "Cannot add sale. Product unit cost is unavailable."
            );
        }

        // CHECK PRODUCT
        const pr = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "checkProduct",
                product_name: itemName
            })
        });

        const products = await pr.json();

        if (!pr.ok) {
            console.error("PRODUCT CHECK ERROR:", products);
            return showMessage("Could not check product.");
        }

        if (!products.length) {
            return showMessage("Product not found.");
        }

        // LOAD BUY STOCK
        const br = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "loadBuyStock",
                product_name: itemName,
                unit: unit
            })
        });

        const buys = await br.json();

        if (!br.ok) {
            console.error("SALE STOCK CHECK ERROR:", buys);
            return showMessage("Could not check stock.");
        }

        // LOAD EXISTING SALES
        const sr = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "loadProductSales",
                product_name: itemName,
                unit: unit
            })
        });

        const existingSales = await sr.json();

        if (!sr.ok) {
            console.error(
                "SALE EXISTING SALES CHECK ERROR:",
                existingSales
            );
            return showMessage("Could not check existing sales.");
        }

        let bought = 0;
        let sold = 0;
        let convertedFrom = 0;
        let convertedTo = 0;

        buys.forEach(b => {
            bought += Number(b.quantity) || 0;
        });

        existingSales.forEach(s => {
            sold += Number(s.quantity) || 0;
        });

        // LOAD CONVERSIONS
        const cr = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "loadConversions",
                product_name: itemName
            })
        });

        const conversions = await cr.json();

        if (!cr.ok) {
            console.error(
                "SALE CONVERSION STOCK CHECK ERROR:",
                conversions
            );
            return showMessage(
                "Could not check conversion stock."
            );
        }

        conversions.forEach(c => {
            if (c.from_unit === unit) {
                convertedFrom += Number(c.from_quantity) || 0;
            }

            if (c.to_unit === unit) {
                convertedTo += Number(c.to_quantity) || 0;
            }
        });

        // STOCK CALCULATION
        const stock =
            bought +
            convertedTo -
            sold -
            convertedFrom;

        if (quantity > stock) {
            return showMessage(
                "Not enough stock available. Current stock: " +
                Math.max(0, stock) +
                " " +
                unit +
                "."
            );
        }

        // ADD SALE
        const r = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "add",
                item_name: itemName,
                unit: unit,
                quantity: quantity,
                cost: cost,
                sold_to: soldTo || null
            })
        });

        const responseText = await r.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (e) {
            result = responseText;
        }

        if (!r.ok) {
            console.error("ADD SALE ERROR:", result);
            return showMessage("Could not record sale.");
        }

        // CLEAR FORM
        document.getElementById("saleProduct").value = "";
        document.getElementById("saleUnit").value = "";
        document.getElementById("saleQuantity").value = "";
        document.getElementById("saleCost").value = "";
        document.getElementById("soldTo").value = "";

        closeAddSale();

        showMessage("Sale added successfully.", true);

        // REFRESH SALES TABLE
        try {
            await loadSales();
        } catch (e) {
            console.error("SALE TABLE REFRESH ERROR:", e);
        }

        return true;

    } catch (e) {
        console.error("ADD SALE ERROR:", e);

        showMessage(
            "Something went wrong while recording sale."
        );
    }
}


/* =========================================================
   LOAD SALES
========================================================= */

/* =========================================================
   LOAD SALES
========================================================= */

async function loadSales(){

const body=
document.getElementById("salesBody");

if(!body){

console.error(
"SALES BODY NOT FOUND: salesBody"
);

return;

}

try{

const fromElement=
document.getElementById("filterFromDate");

const toElement=
document.getElementById("filterToDate");

const from=
fromElement?fromElement.value:"";

const to=
toElement?toElement.value:"";


/* =========================================================
   LOAD SALES FROM SERVER
========================================================= */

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

const responseText=
await r.text();

let sales;

try{

sales=JSON.parse(responseText);

}catch(e){

console.error(
"SALES JSON ERROR:",
responseText
);

sales=[];

}

if(!r.ok){

console.error(
"LOAD SALES ERROR:",
responseText
);

body.innerHTML=
"<tr><td colspan='8'>Could not load sales.</td></tr>";

return;

}


/* =========================================================
   DATE FILTER
========================================================= */

/* =========================================================
   VALIDATE SALES RESPONSE
========================================================= */

if(!Array.isArray(sales)){

console.error(
"LOAD SALES INVALID RESPONSE:",
sales
);

body.innerHTML=
"<tr><td colspan='8'>Could not load sales.</td></tr>";

return;

}


/* =========================================================
   DATE FILTER
========================================================= */

// IGNORE SALES PAGE DATE FILTERS WHILE ADVANCED FILTERS ARE ACTIVE

const hasAdvancedFilters =
    salesSelectedFilters.size > 0 &&
    [...salesSelectedFilters].some(key => {
        const f = salesAdvancedFilters;

        if (key === "sold") return !!f.sold;
        if (key === "date") return !!(f.dateFrom || f.dateTo);
        if (key === "item") return !!f.item;
        if (key === "unit") return !!f.unit;
        if (key === "quantity") return f.quantity !== "";
        if (key === "time") return !!(f.timeFrom || f.timeTo);

        return false;
    });

if (!hasAdvancedFilters && !salesAllTime) {
    sales = sales.filter(sale => {
        if (from && sale.sold_date < from) return false;
        if (to && sale.sold_date > to) return false;

        return true;
    });
}





/* =========================================================
   ADVANCED SALES FILTERS
========================================================= */

sales = sales.filter(sale => {
    const f = salesAdvancedFilters;

    // SOLD TO
    if (
        salesSelectedFilters.has("sold") &&
        f.sold &&
        !String(sale.sold_to || "")
            .toLowerCase()
            .includes(f.sold.toLowerCase())
    ) {
        return false;
    }

    // DATE: From only, To only, or both
    if (salesSelectedFilters.has("date")) {
        if (f.dateFrom && sale.sold_date < f.dateFrom) {
            return false;
        }

        if (f.dateTo && sale.sold_date > f.dateTo) {
            return false;
        }
    }

    // ITEM
    if (
        salesSelectedFilters.has("item") &&
        f.item &&
        sale.item_name !== f.item
    ) {
        return false;
    }

    // UNIT
    if (
        salesSelectedFilters.has("unit") &&
        f.unit &&
        sale.unit !== f.unit
    ) {
        return false;
    }

    // QUANTITY
    if (
        salesSelectedFilters.has("quantity") &&
        f.quantity !== "" &&
        Number(sale.quantity) !== Number(f.quantity)
    ) {
        return false;
    }

    // TIME: From only, To only, or both
    if (salesSelectedFilters.has("time")) {
        const time = String(sale.sold_time || "").slice(0, 5);

        if (!time) return false;

        if (f.timeFrom && time < f.timeFrom) {
            return false;
        }

        if (f.timeTo && time > f.timeTo) {
            return false;
        }
    }

    return true;
});



/* =========================================================
   DISPLAY
========================================================= */

body.innerHTML="";

if(sales.length===0){

body.innerHTML=
"<tr><td colspan='8'>No sales found.</td></tr>";

return;

}


sales.forEach(sale=>{

const row=
document.createElement("tr");


/* SALE NO */

const saleNo=
document.createElement("td");

saleNo.textContent=
sale.sale_no??"";

row.appendChild(saleNo);


/* ITEM */

const item=
document.createElement("td");

item.textContent=
sale.item_name??"";

row.appendChild(item);


/* UNIT */

const unit=
document.createElement("td");

unit.textContent=
sale.unit??"";

row.appendChild(unit);


/* QUANTITY */

const quantity=
document.createElement("td");

quantity.textContent=
sale.quantity??"";

row.appendChild(quantity);


/* COST */

const cost=
document.createElement("td");

cost.textContent=
"₹"+
Number(sale.cost||0).toFixed(2);

row.appendChild(cost);


/* SOLD TO */

const soldTo=
document.createElement("td");

soldTo.textContent=
sale.sold_to||"-";

row.appendChild(soldTo);


/* DATE */

const date=
document.createElement("td");

date.textContent=
sale.sold_date||"-";

row.appendChild(date);

const time=
document.createElement("td");

time.textContent=
sale.sold_time
? String(sale.sold_time).slice(0,8)
: "-";

row.appendChild(time);

/* ACTIONS */

const actions=
document.createElement("td");

actions.className=
"table-actions";


const editButton=
document.createElement("button");

editButton.className=
"edit-btn";

editButton.textContent=
"✏️";

editButton.title=
"Edit Sale";

editButton.onclick=e=>{

e.stopPropagation();

openEditSale(sale);

};


const deleteButton=
document.createElement("button");

deleteButton.className=
"delete-btn";

deleteButton.textContent=
"🗑️";

deleteButton.title=
"Delete Sale";

deleteButton.onclick=e=>{

e.stopPropagation();

deleteSale(sale.sale_no);

};


actions.appendChild(editButton);

actions.appendChild(deleteButton);

row.appendChild(actions);

body.appendChild(row);

});

}catch(e){

console.error(
"LOAD SALES EXCEPTION:",
e
);

body.innerHTML=
"<tr><td colspan='8'>Could not load sales.</td></tr>";

}

}



/* =========================================================
   OPEN EDIT SALE
========================================================= */

async function openEditSale(sale){


const existingUnit = String(sale.unit || "").trim();

try{

    // Verify that the sale's unit still exists.
    const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action: "loadUnits"
        }),
        cache: "no-store"
    });

    if(!response.ok){
        console.error(
            "LOAD SALE UNITS ERROR:",
            await response.text()
        );

        return showMessage(
            "Could not verify unit availability."
        );
    }

    const data = await response.json();
    

    const availableUnits = new Set(
        data.map(row => String(row.unit || "").trim())
            .filter(Boolean)
    );

    // Block opening the edit screen if the unit was deleted.
    if(existingUnit && !availableUnits.has(existingUnit)){
        return showMessage(
            "Unit " + existingUnit +
            " is not available. Please add unit " +
            existingUnit + " back to execute this change."
        );
    }

    await loadSaleProducts();

    document.getElementById("editSaleNo").value =
        sale.sale_no;

    document.getElementById("editSaleProduct").value =
        sale.item_name;

    await loadSaleUnits(
        sale.item_name,
        "editSaleUnit"
    );

    document.getElementById("editSaleUnit").value =
        existingUnit;

    document.getElementById("editSaleQuantity").value =
        sale.quantity;

    const checkbox =
        document.getElementById("editManualSaleCost");

    const costInput =
        document.getElementById("editSaleCost");

    checkbox.checked = false;
costInput.disabled = true;
costInput.value = Number(sale.cost || 0).toFixed(2);

checkbox.onchange = function(){
    costInput.disabled = !checkbox.checked;

    if(!checkbox.checked){
        costInput.value = Number(sale.cost || 0).toFixed(2);
    }
};

    document.getElementById("editSoldTo").value =
        sale.sold_to || "";

    const soldDateInput = document.getElementById("editSoldDate");

soldDateInput.value = sale.sold_date;
soldDateInput.readOnly = true;
soldDateInput.style.pointerEvents = "none";
soldDateInput.tabIndex = -1;


    openModal("editSaleForm");

}catch(error){

    console.error("OPEN EDIT SALE ERROR:", error);

    showMessage(
        "Could not verify unit availability."
    );
}


}



/* =========================================================
   UPDATE SALE
========================================================= */

async function updateSale(){

const saleNo=
document.getElementById("editSaleNo").value;

const itemName=
document.getElementById("editSaleProduct").value;

const unit=
document.getElementById("editSaleUnit").value;

const quantity=
Number(
document.getElementById("editSaleQuantity").value
);

const manualCost=
document.getElementById("editManualSaleCost").checked;

let cost=
Number(
document.getElementById("editSaleCost").value
);

const soldTo=
document.getElementById("editSoldTo").value.trim();

const soldDate=
document.getElementById("editSoldDate").value;


if(
!saleNo||
!itemName||
!unit||
quantity<=0||
!soldDate
){

return showMessage(
"Please fill all sale details correctly."
);

}


/* =========================================================
   CALCULATE COST
========================================================= */

if(!manualCost){

const siteCost=
await getSiteProductCost(
itemName,
unit
);

if(siteCost===null){

return showMessage(
"Could not get product unit cost."
);

}

cost=
siteCost*quantity;

}else{

if(
!Number.isFinite(cost)||
cost<0
){

return showMessage(
"Please enter a valid manual cost."
);

}

}


try{

/* =========================================================
   GET CURRENT SALE
========================================================= */

const sr=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"getSale",
sale_no:saleNo
})
}
);

const currentSales=
await sr.json();

if(
!sr.ok||
!currentSales.length
){

console.error(
currentSales
);

return showMessage(
"Could not find the sale."
);

}


/* =========================================================
   LOAD ALL BUYS
========================================================= */

const br=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"loadAllBuys"
})
}
);

const buys=
await br.json();

if(!br.ok){

console.error(buys);

return showMessage(
"Could not check stock."
);

}


/* =========================================================
   LOAD ALL SALES
========================================================= */

const er=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"loadAllSales"
})
}
);

const allSales=
await er.json();

if(!er.ok){

console.error(allSales);

return showMessage(
"Could not check existing sales."
);

}


const stock={};


/* =========================================================
   BUY STOCK
========================================================= */

buys.forEach(b=>{

const key=
b.product_name+
"||"+
b.unit;

if(!stock[key])
stock[key]=0;

stock[key]+=
Number(b.quantity)||0;

});


/* =========================================================
   EXISTING SALES
   EXCLUDE CURRENT SALE
========================================================= */

allSales.forEach(s=>{

if(
String(s.sale_no)===
String(saleNo)
)return;

const key=
s.item_name+
"||"+
s.unit;

if(!stock[key])
stock[key]=0;

stock[key]-=
Number(s.quantity)||0;

});


/* =========================================================
   CONVERSION STOCK
========================================================= */

const cr=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"loadConversions",
product_name:itemName
})
}
);

const conversions=
await cr.json();

if(!cr.ok){

console.error(
"UPDATE SALE CONVERSION STOCK ERROR:",
conversions
);

return showMessage(
"Could not check conversion stock."
);

}


conversions.forEach(c=>{

const fromKey=
c.product_name+
"||"+
c.from_unit;

const toKey=
c.product_name+
"||"+
c.to_unit;


/* REMOVE FROM UNIT */

if(!stock[fromKey])
stock[fromKey]=0;

stock[fromKey]-=
Number(c.from_quantity)||0;


/* ADD TO UNIT */

if(!stock[toKey])
stock[toKey]=0;

stock[toKey]+=
Number(c.to_quantity)||0;

});


/* =========================================================
   CHECK AVAILABLE STOCK
========================================================= */

const newKey=
itemName+
"||"+
unit;

const availableStock=
stock[newKey]||0;


if(quantity>availableStock){

return showMessage(
"Not enough stock available. Current stock: "+
availableStock+
" "+
unit+
"."
);

}



/* =========================================================
   PASSWORD VERIFICATION
========================================================= */



const oldSale = currentSales[0];

if (!await verifyAccountPassword(
    "sale_edit",
    saleNo,
    "modify",
    {
        product_name: oldSale.item_name,
        from_quantity: oldSale.quantity,
        to_quantity: quantity,
        from_unit: oldSale.unit,
        to_unit: unit,
        from_cost: Number(oldSale.cost) || 0,
        to_cost: Number(cost) || 0
    }
)) return;




/* =========================================================
   UPDATE SALE
========================================================= */

const r=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"update",
sale_no:saleNo,
item_name:itemName,
unit:unit,
quantity:quantity,
cost:cost,
sold_to:soldTo||null,
sold_date:soldDate
})
}
);

const responseText=
await r.text();

let result;

try{

result=JSON.parse(responseText);

}catch(e){

result=responseText;

}

if(!r.ok){

console.error(
"UPDATE SALE ERROR:",
result
);

return showMessage(
"Could not update sale."
);

}


/* =========================================================
   SUCCESS
========================================================= */

cancelEditSale();

showMessage(
"Sale updated successfully.",
true
);

try{

await loadSales();

}catch(e){

console.error(
"UPDATE SALE REFRESH ERROR:",
e
);

}

}catch(e){

console.error(
"UPDATE SALE ERROR:",
e
);

showMessage(
"Something went wrong while updating sale."
);

}

}


/* =========================================================
   DELETE SALE
========================================================= */


async function deleteSale(saleNo){

if(!confirm("Delete this sale?"))
return;

try{

const saleResponse = await fetch("/api/sales", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        action: "getSale",
        sale_no: saleNo
    })
});

const saleData = await saleResponse.json();

if(!saleResponse.ok || !saleData.length){
    console.error("GET SALE ERROR:", saleData);
    return showMessage("Could not find the sale.");
}

const sale = saleData[0];

/* =========================================================
   PASSWORD VERIFICATION
========================================================= */

if(!await verifyAccountPassword(
    "sale_delete",
    saleNo,
    "delete",
    {
        product_name: sale.item_name,
        from_quantity: sale.quantity,
        to_quantity: 0,
        from_unit: sale.unit,
        to_unit: sale.unit,
        from_cost: Number(sale.cost) || 0,
        to_cost: 0
    }
)) return;

/* =========================================================
   DELETE SALE
========================================================= */

const r=await fetch(
"/api/sales",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"delete",
sale_no:saleNo
})
}
);

const responseText=
await r.text();

if(!r.ok){

console.error(
"DELETE SALE ERROR:",
responseText
);

return showMessage(
"Could not delete sale."
);

}


/* =========================================================
   AUDIT LOG
========================================================= */



showMessage(
"Sale deleted successfully.",
true
);


/* =========================================================
   REFRESH SALES
========================================================= */

try{

await loadSales();

}catch(e){

console.error(
"DELETE SALE REFRESH ERROR:",
e
);

}

}catch(e){

console.error(
"DELETE SALE ERROR:",
e
);

await logAccountAction(
"sale_delete",
saleNo,
"deletion_failed"
);

showMessage(
"Something went wrong while deleting sale."
);

}

}


/* =========================================================
   CANCEL EDIT SALE
========================================================= */

function cancelEditSale(){

closeModal("editSaleForm");

}
// CLOSE EDIT SALE WHEN CLICKING OUTSIDE


/* =========================================================
   DATE FILTER
========================================================= */


function areSalesAdvancedFiltersActive() {
    const f = salesAdvancedFilters;

    return [
        salesSelectedFilters.has("sold") && !!f.sold,
        salesSelectedFilters.has("date") && !!(f.dateFrom || f.dateTo),
        salesSelectedFilters.has("item") && !!f.item,
        salesSelectedFilters.has("unit") && !!f.unit,
        salesSelectedFilters.has("quantity") && f.quantity !== "",
        salesSelectedFilters.has("time") && !!(f.timeFrom || f.timeTo)
    ].some(Boolean);
}

function updateSalesAllTimeButtonState() {
    const button = document.getElementById("salesAllTime");

    if (!button) return;

    const filtersActive = areSalesAdvancedFiltersActive();

    button.disabled = filtersActive;
    button.style.opacity = filtersActive ? "0.5" : "1";
    button.style.cursor = filtersActive ? "not-allowed" : "pointer";
    button.title = filtersActive
        ? "Clear advanced filters to use All Time"
        : "Show All Time sales";
}

function dateFilterChanged() {
    // Do not change the main date filter while advanced filters are active.
    if (areSalesAdvancedFiltersActive()) {
        return;
    }

    salesAllTime = false;

    const button = document.getElementById("salesAllTime");

    if (button) {
        button.classList.remove("active");
        button.textContent = "All Time";
    }

    loadSales();
    loadTotalSold();
    loadProfitMargin();
}

function setSalesAllTime() {
    // Block All Time while any advanced filter is applied.
    if (areSalesAdvancedFiltersActive()) {
        updateSalesAllTimeButtonState();
        return;
    }

    salesAllTime = !salesAllTime;

    const button = document.getElementById("salesAllTime");

    if (button) {
        button.classList.toggle("active", salesAllTime);
        button.textContent = "All Time";
    }

    loadSales();
    loadTotalSold();
    loadProfitMargin();
}




/* =========================================
   EXPORT SALES BUTTON
========================================= */

function createExportSalesButton() {
    const salesSection = document.getElementById("salesSection");

    if (!salesSection || document.getElementById("exportSalesButton")) {
        return;
    }

    const addSaleButton = [...salesSection.querySelectorAll("button")]
        .find(b => /add\s*sale/i.test(b.textContent.trim()));

    if (!addSaleButton) {
        return;
    }

    const button = document.createElement("button");
    button.id = "exportSalesButton";
    button.type = "button";
    button.textContent = "Export";

    button.style.cssText = `
        padding: 10px 20px;
        margin-right: 10px;
        border: none;
        border-radius: 8px;
        background: #2563eb;
        color: white;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
    `;

    button.onclick = exportSalesToCSV;

    addSaleButton.parentNode.insertBefore(button, addSaleButton);
}

createExportSalesButton();

function updateExportSalesButtonVisibility() {
    const button = document.getElementById("exportSalesButton");
    const salesSection = document.getElementById("salesSection");

    if (button && salesSection) {
        button.style.display =
            salesSection.classList.contains("active") ? "block" : "none";
    }
}




async function exportSalesToCSV() {
    try {
        const fromDate =
            document.getElementById("filterFromDate")?.value || "";

        const toDate =
            document.getElementById("filterToDate")?.value || "";

        const allTime = salesAllTime;

        // Load sales through the existing server endpoint
        const response = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "load"
            })
        });

        const responseText = await response.text();

        let sales;

        try {
            sales = JSON.parse(responseText);
        } catch {
            console.error("Sales export response:", responseText);
            showMessage("Could not read sales data.");
            return;
        }

        if (!response.ok || !Array.isArray(sales)) {
            console.error("Sales export error:", sales);
            showMessage("Could not load sales for export.");
            return;
        }

        // Apply the same date filtering as the Sales section
        if (!allTime) {
            sales = sales.filter(sale => {
                if (fromDate && sale.sold_date < fromDate) {
                    return false;
                }

                if (toDate && sale.sold_date > toDate) {
                    return false;
                }

                return true;
            });
        }

        if (sales.length === 0) {
            showMessage("No sales available for the selected dates.");
            return;
        }

        // Export only these five columns
        const headers = ["Item", "Unit", "Quantity", "Cost", "Date"];

        const escapeCSV = value =>
            '"' + String(value ?? "").replace(/"/g, '""') + '"';

        const rows = [
            headers.map(escapeCSV).join(","),
            ...sales.map(sale => [
                sale.item_name,
                sale.unit,
                sale.quantity,
                Number(sale.cost || 0).toFixed(2),
                sale.sold_date
            ].map(escapeCSV).join(","))
        ];

        const blob = new Blob(
            ["\uFEFF" + rows.join("\r\n")],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "Sales_Export.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {
        console.error("Sales export error:", error);
        showMessage("Could not export sales.");
    }
}


/* =========================================================
   SALES FILTER DROPDOWN
========================================================= */

let salesAdvancedFilters = {
    sold: "",
    dateFrom: "",
    dateTo: "",
    item: "",
    unit: "",
    quantity: "",
    timeFrom: "",
    timeTo: ""
};

let salesSelectedFilters = new Set();
let salesFilterDraft = null;


function createSalesFilterButton() {
    const section = document.getElementById("salesSection");

    if (
        !section ||
        document.getElementById("salesFilterButton")
    ) {
        return;
    }

    const allTimeButton =
        document.getElementById("salesAllTime");

    if (!allTimeButton) {
        console.warn("Sales All Time button not found.");
        return;
    }

    // =====================================
    // FILTER BUTTON 🔽
    // =====================================

    const button = document.createElement("button");
    button.id = "salesFilterButton";
    button.type = "button";
    button.textContent = "🔽";
    button.title = "Filter Sales";
    button.setAttribute("aria-label", "Filter Sales");

    button.style.cssText = `
    padding: 8px 13px;
    margin-left: 8px;
    border: 1px solid #16a34a;
    border-radius: 8px;
    background: #ffffff;
    color: #16a34a;
    font-size: 18px;
    cursor: pointer;
    vertical-align: middle;
    transition: background 0.2s, color 0.2s;
`;

    button.addEventListener(
        "click",
        toggleSalesFilterDropdown
    );

    // =====================================
    // CLEAR FILTER BUTTON 🗑️
    // =====================================

    const clearButton = document.createElement("button");
    clearButton.id = "salesClearFilterButton";
    clearButton.type = "button";
    clearButton.textContent = "🗑️";
    clearButton.title = "Clear Sales Filters";
    clearButton.setAttribute(
        "aria-label",
        "Clear Sales Filters"
    );

    clearButton.style.cssText = `
    padding: 8px 13px;
    margin-left: 6px;
    border: 1px solid #dc2626;
    border-radius: 8px;
    background: #ffffff;
    color: #dc2626;
    font-size: 18px;
    cursor: pointer;
    vertical-align: middle;
    transition: background 0.2s, color 0.2s;
`;

    clearButton.addEventListener("click", function(event) {
        event.stopPropagation();

        clearSalesAdvancedFilters();

        const dropdown =
            document.getElementById("salesFilterDropdown");

        if (dropdown) {
            dropdown.style.display = "none";
        }
    });

    // =====================================
    // PLACE BOTH BUTTONS SIDE BY SIDE
    // =====================================

    allTimeButton.insertAdjacentElement(
        "afterend",
        button
    );

    button.insertAdjacentElement(
        "afterend",
        clearButton
    );

    // Create the existing filter dropdown.
    createSalesFilterDropdown();
}

function updateSalesFilterButtonColors() {

    const filterButton =
        document.getElementById("salesFilterButton");

    const deleteButton =
        document.getElementById("salesClearFilterButton");

    const hasActiveFilters =
        salesSelectedFilters.size > 0 &&
        [...salesSelectedFilters].some(key => {
            const f = salesAdvancedFilters;

            if (key === "sold") return !!f.sold;
            if (key === "date") return !!(f.dateFrom || f.dateTo);
            if (key === "item") return !!f.item;
            if (key === "unit") return !!f.unit;
            if (key === "quantity") return f.quantity !== "";
            if (key === "time") return !!(f.timeFrom || f.timeTo);

            return false;
        });

    if (filterButton) {
        filterButton.style.background =
            hasActiveFilters ? "#16a34a" : "#ffffff";

        filterButton.style.color =
            hasActiveFilters ? "#ffffff" : "#16a34a";
    }

    if (deleteButton) {
        deleteButton.style.background =
            hasActiveFilters ? "#dc2626" : "#ffffff";

        deleteButton.style.color =
            hasActiveFilters ? "#ffffff" : "#dc2626";
    }
}


function createSalesFilterDropdown() {
    if (document.getElementById("salesFilterDropdown")) {
        return;
    }

    const dropdown = document.createElement("div");
    dropdown.id = "salesFilterDropdown";

    dropdown.style.cssText = `
    display: none;
    position: absolute;
    right: 0;
    top: calc(100% + 5px);
    width: 270px;
    max-width: calc(100vw - 24px);
    max-height: 65vh;
    overflow-y: auto;
    padding: 12px;
    background: #ffffff;
    color: #1f2937;
    border: 1px solid #d1d5db;
    border-radius: 5px 0 0 5px;
    box-shadow: 0 5px 16px rgba(0,0,0,0.12);
    z-index: 9999;
    box-sizing: border-box;
`;

    const wrapper = document.createElement("div");
    wrapper.id = "salesFilterWrapper";

    wrapper.style.cssText = `
        position: relative;
        display: inline-block;
        vertical-align: middle;
    `;

    const button = document.getElementById("salesFilterButton");

    button.parentNode.insertBefore(wrapper, button);
    wrapper.appendChild(button);
    wrapper.appendChild(dropdown);

    dropdown.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:17px;">🔽 Filter Sales</strong>

<button type="button" id="salesFilterClose"
    class="modal-close"
    aria-label="Close Filter Sales">×</button>

        </div>

        
<div id="salesFilterMessage"
    style="display:none;color:#dc2626;font-size:13px;margin:0 0 10px 0;">
</div>

<div id="salesFilterOptions"></div>
        <div style="display:flex;gap:8px;margin-top:16px;">
            <button type="button" id="salesFilterClear"
                style="flex:1;padding:10px;border:1px solid #d1d5db;border-radius:7px;background:#fff;cursor:pointer;">
                Clear All
            </button>

            <button type="button" id="salesFilterApply"
                style="flex:1;padding:10px;border:none;border-radius:7px;background:#2563eb;color:white;font-weight:600;cursor:pointer;">
                Apply Filters
            </button>
        </div>
    `;

    const filters = [
        { key: "sold", icon: "👤", label: "1. Sold" },
        { key: "date", icon: "📅", label: "2. Date" },
        { key: "item", icon: "📦", label: "3. Item" },
        { key: "unit", icon: "📏", label: "4. Unit" },
        { key: "quantity", icon: "🔢", label: "5. Quantity" },
        { key: "time", icon: "🕒", label: "6. Time" }
    ];

    const options = document.getElementById("salesFilterOptions");

    filters.forEach(filter => {
        const row = document.createElement("div");

        row.style.cssText = `
            display:flex;
            align-items:center;
            gap:10px;
            padding:10px 0;
            border-bottom:1px solid #f3f4f6;
        `;

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = "salesFilterCheck_" + filter.key;
        checkbox.checked = salesSelectedFilters.has(filter.key);
        checkbox.style.cssText = "width:17px;height:17px;cursor:pointer;";

        const label = document.createElement("label");
        label.htmlFor = checkbox.id;
        label.style.cssText = "flex:1;cursor:pointer;font-size:14px;";
        label.textContent = filter.icon + "  " + filter.label;

        const fields = document.createElement("div");
        fields.id = "salesFilterFields_" + filter.key;
        fields.style.cssText = "display:none;padding:4px 0 12px 27px;";

        checkbox.addEventListener("change", () => {
    if (checkbox.checked) {
        salesSelectedFilters.add(filter.key);
    } else {
        salesSelectedFilters.delete(filter.key);
    }

    fields.style.display =
        checkbox.checked ? "block" : "none";

    updateSalesFilterButtonColors();
});

        row.appendChild(checkbox);
        row.appendChild(label);
        options.appendChild(row);
        options.appendChild(fields);
    });

    document.getElementById("salesFilterClose").onclick = () => {
    dropdown.style.display = "none";
};

document.getElementById("salesFilterClear").onclick = clearSalesAdvancedFilters;
document.getElementById("salesFilterApply").onclick = applySalesAdvancedFilters;

// PRESS ENTER TO APPLY FILTER
dropdown.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && event.target.tagName !== "TEXTAREA") {
        event.preventDefault();
        applySalesAdvancedFilters();
    }
});

buildSalesFilterFields();
}

function buildSalesFilterFields() {
    const fields = {
        sold: `
            <input id="salesFilterSold" placeholder="Enter customer name"
                style="width:100%;padding:9px;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box;">
        `,
        date: `
            <label style="display:block;font-size:12px;margin-bottom:4px;">From date</label>
            <input type="date" id="salesFilterDateFrom"
                style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box;">
            <label style="display:block;font-size:12px;margin:9px 0 4px;">To date</label>
            <input type="date" id="salesFilterDateTo"
                style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box;">
        `,
        item: `
            <select id="salesFilterItem"
                style="width:100%;padding:9px;border:1px solid #d1d5db;border-radius:6px;">
                <option value="">All items</option>
            </select>
        `,
        unit: `
            <select id="salesFilterUnit"
                style="width:100%;padding:9px;border:1px solid #d1d5db;border-radius:6px;">
                <option value="">All units</option>
            </select>
        `,
        
        quantity: `
            <label style="display:block;font-size:12px;margin-bottom:4px;">Quantity</label>
            <input type="number" min="0" step="any" id="salesFilterQuantity" placeholder="Enter quantity"
                style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box;">
        `,

        time: `
            <label style="display:block;font-size:12px;margin-bottom:4px;">From time</label>
            <input type="time" id="salesFilterTimeFrom"
                style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box;">
            <label style="display:block;font-size:12px;margin:9px 0 4px;">To time</label>
            <input type="time" id="salesFilterTimeTo"
                style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;box-sizing:border-box;">
        `
    };

    Object.entries(fields).forEach(([key, html]) => {
        const container = document.getElementById("salesFilterFields_" + key);
        if (container) container.innerHTML = html;
    });
}

async function toggleSalesFilterDropdown(event) {
    if (event) event.stopPropagation();

    const dropdown = document.getElementById("salesFilterDropdown");

    if (!dropdown) return;

    if (dropdown.style.display !== "none") {
        dropdown.style.display = "none";
        return;
    }

    dropdown.style.display = "block";

    await populateSalesFilterDropdown();

    restoreSalesFilterInputs();
}

// CLICK OUTSIDE TO CLOSE FILTER
document.addEventListener("click", function (event) {
    const wrapper = document.getElementById("salesFilterWrapper");
    const dropdown = document.getElementById("salesFilterDropdown");

    if (!wrapper || !dropdown) return;

    if (
        dropdown.style.display !== "none" &&
        !wrapper.contains(event.target)
    ) {
        dropdown.style.display = "none";
    }
});

async function populateSalesFilterDropdown() {
    try {
        const response = await fetch("/api/sales", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "load" })
        });

        const sales = await response.json();

        if (!response.ok || !Array.isArray(sales)) return;

        const itemSelect = document.getElementById("salesFilterItem");
        const unitSelect = document.getElementById("salesFilterUnit");

        const oldItem = itemSelect.value;
        const oldUnit = unitSelect.value;

        itemSelect.innerHTML = '<option value="">All items</option>';
        unitSelect.innerHTML = '<option value="">All units</option>';

        [...new Set(sales.map(s => s.item_name).filter(Boolean))]
            .sort()
            .forEach(item => {
                const option = document.createElement("option");
                option.value = item;
                option.textContent = item;
                itemSelect.appendChild(option);
            });

        [...new Set(sales.map(s => s.unit).filter(Boolean))]
            .sort()
            .forEach(unit => {
                const option = document.createElement("option");
                option.value = unit;
                option.textContent = unit;
                unitSelect.appendChild(option);
            });

        itemSelect.value = oldItem;
        unitSelect.value = oldUnit;

    } catch (error) {
        console.error("POPULATE SALES FILTER ERROR:", error);
    }
}


function restoreSalesFilterInputs() {
    const values = {
        salesFilterSold: salesAdvancedFilters.sold,
        salesFilterDateFrom: salesAdvancedFilters.dateFrom,
        salesFilterDateTo: salesAdvancedFilters.dateTo,
        salesFilterItem: salesAdvancedFilters.item,
        salesFilterUnit: salesAdvancedFilters.unit,
        salesFilterQuantity: salesAdvancedFilters.quantity,
        salesFilterTimeFrom: salesAdvancedFilters.timeFrom,
        salesFilterTimeTo: salesAdvancedFilters.timeTo
    };

    Object.entries(values).forEach(([id, value]) => {
        const input = document.getElementById(id);
        if (input) input.value = value ?? "";
    });

    ["sold", "date", "item", "unit", "quantity", "time"].forEach(key => {
        const checkbox = document.getElementById("salesFilterCheck_" + key);
        const fields = document.getElementById("salesFilterFields_" + key);

        if (checkbox) checkbox.checked = salesSelectedFilters.has(key);
        if (fields) {
            fields.style.display = salesSelectedFilters.has(key) ? "block" : "none";
        }
    });
}




function applySalesAdvancedFilters() {
    const get = id =>
        document.getElementById(id)?.value.trim() || "";

    const next = {
        sold: get("salesFilterSold"),
        dateFrom: get("salesFilterDateFrom"),
        dateTo: get("salesFilterDateTo"),
        item: get("salesFilterItem"),
        unit: get("salesFilterUnit"),
        quantity: get("salesFilterQuantity"),
        timeFrom: get("salesFilterTimeFrom"),
        timeTo: get("salesFilterTimeTo")
    };

    const hasValue = {
        sold: salesSelectedFilters.has("sold") && !!next.sold,
        date: salesSelectedFilters.has("date") &&
              (!!next.dateFrom || !!next.dateTo),
        item: salesSelectedFilters.has("item") && !!next.item,
        unit: salesSelectedFilters.has("unit") && !!next.unit,
        quantity: salesSelectedFilters.has("quantity") &&
                  next.quantity !== "",
        time: salesSelectedFilters.has("time") &&
              (!!next.timeFrom || !!next.timeTo)
    };

    const hasSelectedValue = Object.values(hasValue).some(Boolean);

    const message = document.getElementById("salesFilterMessage");

    if (!hasSelectedValue) {
        if (message) {
            message.textContent = "Please select filter";
            message.style.display = "block";

            clearTimeout(message.hideTimer);

            message.hideTimer = setTimeout(() => {
                message.style.display = "none";
            }, 3000);
        }

        return;
    }

    if (
        salesSelectedFilters.has("date") &&
        next.dateFrom &&
        next.dateTo &&
        next.dateFrom > next.dateTo
    ) {
        return showMessage(
            "From date cannot be later than To date."
        );
    }

    if (
        salesSelectedFilters.has("time") &&
        next.timeFrom &&
        next.timeTo &&
        next.timeFrom > next.timeTo
    ) {
        return showMessage(
            "From time cannot be later than To time."
        );
    }

    if (message) {
        message.style.display = "none";
        clearTimeout(message.hideTimer);
    }

    salesAdvancedFilters = next;

    const dropdown = document.getElementById("salesFilterDropdown");

    if (dropdown) {
        dropdown.style.display = "none";
    }

    updateSalesFilterButtonColors();
    updateSalesAllTimeButtonState();

    loadSales();
}




function clearSalesAdvancedFilters() {
    salesSelectedFilters.clear();

    salesAdvancedFilters = {
        sold: "",
        dateFrom: "",
        dateTo: "",
        item: "",
        unit: "",
        quantity: "",
        timeFrom: "",
        timeTo: ""
    };

    restoreSalesFilterInputs();

    updateSalesFilterButtonColors();
    updateSalesAllTimeButtonState();

    // Restore the normal Sales page date filter and All Time button.
    loadSales();
    loadTotalSold();
    loadProfitMargin();
}


if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createSalesFilterButton);
} else {
    createSalesFilterButton();
}
