async function toggleAddBuy(){

const f=document.getElementById("addBuyForm");

if(f.style.display==="block"){

closeAddBuy();

}else{

openModal("addBuyForm");

const product =
document.getElementById("buyProduct");

const unit =
document.getElementById("buyUnit");

if(product)
product.value="";

if(unit)
unit.value="";

await loadBuyProducts();

await loadBuyUnits(
    "",
    "buyUnit"
);

if(
    globalUnit &&
    unit &&
    [...unit.options].some(
        o=>o.value===globalUnit
    )
){

    unit.value=globalUnit;

}

}

}


function closeAddBuy(){

closeModal("addBuyForm");

}




/* =========================================================
   LOAD BUY PRODUCTS
========================================================= */

async function loadBuyProducts(){

const selects=[
document.getElementById("buyProduct"),
document.getElementById("editBuyProduct")
];

try{

const r=await fetch(
"/api/products",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"loadProductNames"
})
}
);

const products=await r.json();

if(!r.ok){

console.error(
"BUY PRODUCTS LOAD ERROR:",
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

if(old)
s.value=old;

});


/* =========================================================
   REFRESH GLOBAL UNIT DROPDOWNS
========================================================= */

if(typeof loadBuyUnits==="function"){

await loadBuyUnits(
"",
"buyUnit"
);

await loadBuyUnits(
"",
"editBuyUnit"
);

}

}catch(e){

console.error(
"BUY PRODUCTS ERROR:",
e
);

}

}




/* =========================================================
   LOAD GLOBAL UNITS FOR BUY
========================================================= */

async function loadBuyUnits(productName,selectId){

const select=
document.getElementById(selectId);

if(!select)
return;

try{

const r=await fetch(
"/api/products",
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
"BUY UNITS LOAD ERROR:",
data
);

return;

}

const currentUnit=
select.value;

select.innerHTML="";

const defaultOption=
document.createElement("option");

defaultOption.value="";

defaultOption.textContent=
"Select Unit";

select.appendChild(
defaultOption
);

const units=[];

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

units.forEach(unit=>{

const option=
document.createElement("option");

option.value=unit;

option.textContent=unit;

select.appendChild(option);

});

if(
    currentUnit &&
    units.includes(currentUnit)
){

    select.value=currentUnit;

}

}catch(e){

console.error(
"BUY UNITS ERROR:",
e
);

}

}



/* =========================================================
   LOAD UNITS WHEN BUY PRODUCT CHANGES
========================================================= */

document.getElementById("buyProduct")?.addEventListener(
"change",
function(){

loadBuyUnits(
this.value,
"buyUnit"
);

}
);



/* =========================================================
   LOAD UNITS WHEN EDIT BUY PRODUCT CHANGES
========================================================= */

document.getElementById("editBuyProduct")?.addEventListener(
"change",
function(){

loadBuyUnits(
this.value,
"editBuyUnit"
);

}
);




/* =========================================================
   ADD BUY
========================================================= */

async function addBuy(){

const productName=
document.getElementById("buyProduct").value;

const unit=
document.getElementById("buyUnit").value;

const quantity=
Number(
document.getElementById("buyQuantity").value
);

const totalCost=
Number(
document.getElementById("buyCost").value
);

if(
!productName||
!unit||
quantity<=0||
totalCost<0
){

return showMessage(
"Please fill all purchase details correctly."
);

}

try{

const r=await fetch(
"/api/buys",
{
method:"POST",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({
action:"add",
product_name:productName,
unit:unit,
quantity:quantity,
total_cost:totalCost,
buy_date:getTodayDate()
})
}
);

const responseText=await r.text();

let x;

try{
    x=responseText ? JSON.parse(responseText) : {};
}catch(e){
    x=responseText;
}

if(!r.ok){

console.error(
"ADD PURCHASE ERROR:",
x
);

return showMessage(
"Could not record purchase."
);



}

document.getElementById(
"buyProduct"
).value="";

document.getElementById(
"buyUnit"
).value="";

document.getElementById(
"buyQuantity"
).value="";

document.getElementById(
"buyCost"
).value="";

closeAddBuy();

showMessage(
"Purchase added successfully.",
true
);

}catch(e){

console.error(
"ADD BUY ERROR:",
e
);

showMessage(
"Something went wrong while adding purchase."
);

return;

}

try{

await loadProducts();

await loadBuyProducts();

await loadBuys();

await loadTotalBuy();

await loadProfitMargin();

}catch(e){

console.error(
"PURCHASE REFRESH ERROR:",
e
);

}

}



/* =========================================================
   LOAD BUYS
========================================================= */

async function loadBuys(){

const body=
document.getElementById("buyBody");

try{

const r=await fetch(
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

const buys=await r.json();

if(!r.ok){

console.error(
"LOAD BUYS ERROR:",
buys
);

return;
}

body.innerHTML="";

if(!buys.length){

body.innerHTML=
"<tr><td colspan='7'>No purchases found for selected dates.</td></tr>";

return;

}

let filteredBuys=buys;

if(!buyAllTime){

const fromElement=
document.getElementById("buyFromDate");

const toElement=
document.getElementById("buyToDate");

const from=
fromElement?
fromElement.value:
"";

const to=
toElement?
toElement.value:
"";

if(from){

filteredBuys=
filteredBuys.filter(
buy=>buy.buy_date>=from
);

}

if(to){

filteredBuys=
filteredBuys.filter(
buy=>buy.buy_date<=to
);

}

}

if(!filteredBuys.length){

body.innerHTML=
"<tr><td colspan='7'>No purchases found for selected dates.</td></tr>";

return;

}

filteredBuys.forEach(buy=>{

const row=
document.createElement("tr");

[
buy.buy_no,
buy.product_name,
buy.unit,
buy.quantity,
"₹"+
Number(buy.total_cost).toFixed(2),
buy.buy_date
].forEach(v=>{

const c=
document.createElement("td");

c.textContent=v;

row.appendChild(c);

});


const ac=
document.createElement("td");

ac.className=
"table-actions";


const eb=
document.createElement("button");

eb.className=
"edit-btn";

eb.textContent=
"✏️";

eb.title=
"Edit Purchase";

eb.onclick=e=>{

e.stopPropagation();

openEditBuy(buy);

};


const db=
document.createElement("button");

db.className=
"delete-btn";

db.textContent=
"🗑️";

db.title=
"Delete Purchase";

db.onclick=e=>{

e.stopPropagation();

deleteBuy(buy.buy_no);

};


ac.append(
eb,
db
);

row.appendChild(ac);

body.appendChild(row);

});

}catch(e){

console.error(
"LOAD BUYS ERROR:",
e
);

}

}



/* =========================================================
   BUY DATE FILTER
========================================================= */

function dateBuyFilterChanged(){

buyAllTime=false;

const button=
document.getElementById("buyAllTime");

if(button){

button.classList.remove("active");

button.textContent=
"All Time";

}

loadBuys();

loadTotalBuy();

loadProfitMargin();

}



/* =========================================================
   BUY ALL TIME
========================================================= */

function setBuyAllTime(){

buyAllTime=
!buyAllTime;

const button=
document.getElementById("buyAllTime");

if(button){

if(buyAllTime){

button.classList.add("active");

}else{

button.classList.remove("active");

}

button.textContent=
"All Time";

}

loadBuys();

loadTotalBuy();

loadProfitMargin();

}



/* =========================================================
   OPEN EDIT BUY
========================================================= */


async function openEditBuy(buy){


const existingUnit = String(buy.unit || "").trim();

try{

    const response = await fetch("/api/products", {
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
        console.error("LOAD UNITS ERROR:", await response.text());
        return showMessage("Could not verify unit availability.");
    }

    const data = await response.json();

    const availableUnits = new Set(
        data.map(row => String(row.unit || "").trim())
            .filter(Boolean)
    );

    if(existingUnit && !availableUnits.has(existingUnit)){
        return showMessage(
            "Unit " + existingUnit +
            " is not available. Please add unit " +
            existingUnit + " back to execute this change."
        );
    }

    const unitSelect = document.getElementById("editBuyUnit");

    document.getElementById("editBuyNo").value = buy.buy_no;
    document.getElementById("editBuyProduct").value = buy.product_name;
    document.getElementById("editBuyQuantity").value = buy.quantity;
    document.getElementById("editBuyCost").value = buy.total_cost;
    document.getElementById("editBuyDate").value = buy.buy_date;
const buyDateInput = document.getElementById("editBuyDate");

    buyDateInput.readOnly = true;
buyDateInput.style.pointerEvents = "none";
buyDateInput.tabIndex = -1;

    await loadBuyUnits("", "editBuyUnit");

    unitSelect.value = existingUnit;

    openModal("editBuyForm");

}catch(error){

    console.error("OPEN EDIT BUY ERROR:", error);
    showMessage("Could not verify unit availability.");

}

}


/* =========================================================
   VALIDATE PURCHASE EDIT / DELETE AGAINST SALES & CONVERSIONS
========================================================= */

async function validateBuyStockChange(buyNo, oldBuy, replacementBuy) {

    const [buyResponse, salesResponse, conversionResponse] =
        await Promise.all([
            fetch("/api/buys", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "getAllBuyStock" })
            }),

            fetch("/api/buys", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "getAllSalesStock" })
            }),

            fetch("/api/products", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "loadConversions" })
            })
        ]);

    const [allBuys, allSales, conversions] = await Promise.all([
        buyResponse.json(),
        salesResponse.json(),
        conversionResponse.json()
    ]);

    if (
        !buyResponse.ok ||
        !salesResponse.ok ||
        !conversionResponse.ok ||
        !Array.isArray(allBuys) ||
        !Array.isArray(allSales) ||
        !Array.isArray(conversions)
    ) {
        throw new Error("Could not load complete purchase, sales, and conversion records.");
    }

    const affectedProducts = new Set([
        String(oldBuy.product_name || "").trim()
    ]);

    if (replacementBuy) {
        affectedProducts.add(
            String(replacementBuy.product_name || "").trim()
        );
    }

    const purchasedStock = {};
    const convertedStock = {};
    const finalStock = {};

    function addStock(map, product, unit, quantity) {
        product = String(product || "").trim();
        unit = String(unit || "").trim();

        if (!product || !unit) return;

        if (!map[product]) map[product] = {};

        map[product][unit] =
            (map[product][unit] || 0) + (Number(quantity) || 0);
    }

    function getStock(map, product, unit) {
        return Number(map[product]?.[unit] || 0);
    }

    // 1. Purchases excluding the purchase being edited or deleted.
    for (const buy of allBuys) {
        if (String(buy.buy_no) === String(buyNo)) continue;

        const product = String(buy.product_name || "").trim();

        if (!affectedProducts.has(product)) continue;

        addStock(purchasedStock, product, buy.unit, buy.quantity);
    }

    // Include the proposed purchase when editing.
    if (replacementBuy) {
        addStock(
            purchasedStock,
            replacementBuy.product_name,
            replacementBuy.unit,
            replacementBuy.quantity
        );
    }

    // 2. Copy purchase stock, then apply all conversions.
    for (const [product, units] of Object.entries(purchasedStock)) {
        for (const [unit, quantity] of Object.entries(units)) {
            addStock(convertedStock, product, unit, quantity);
        }
    }

    for (const conversion of conversions) {
        const product = String(conversion.product_name || "").trim();

        if (!affectedProducts.has(product)) continue;

        addStock(
            convertedStock,
            product,
            conversion.from_unit,
            -(Number(conversion.from_quantity) || 0)
        );

        addStock(
            convertedStock,
            product,
            conversion.to_unit,
            Number(conversion.to_quantity) || 0
        );
    }

    // 3. Copy converted stock, then subtract all sales.
    for (const [product, units] of Object.entries(convertedStock)) {
        for (const [unit, quantity] of Object.entries(units)) {
            addStock(finalStock, product, unit, quantity);
        }
    }

    for (const sale of allSales) {
        const product = String(
            sale.item_name ?? sale.product_name ?? ""
        ).trim();

        if (!affectedProducts.has(product)) continue;

        addStock(
            finalStock,
            product,
            sale.unit,
            -(Number(sale.quantity) || 0)
        );
    }

    // 4. Block changes that would make any affected unit's stock negative.
    for (const [product, units] of Object.entries(finalStock)) {
        if (!affectedProducts.has(product)) continue;

        for (const [unit, remaining] of Object.entries(units)) {
            if (remaining >= -0.000001) continue;

            const stockBeforeSales = getStock(convertedStock, product, unit);

            let reason;
            let usedQuantity = 0;

            // If stock is already insufficient after conversions,
            // identify conversions as the cause.
            if (stockBeforeSales < -0.000001) {
                reason = "converted";

                usedQuantity = conversions.reduce((total, conversion) => {
                    if (
                        String(conversion.product_name || "").trim() === product &&
                        String(conversion.from_unit || "").trim() === unit
                    ) {
                        return total +
                            (Number(conversion.from_quantity) || 0);
                    }

                    return total;
                }, 0);

            } else {
                // Otherwise, the shortage is caused by sales.
                reason = "sold";

                usedQuantity = allSales.reduce((total, sale) => {
                    const saleProduct = String(
                        sale.item_name ?? sale.product_name ?? ""
                    ).trim();

                    if (
                        saleProduct === product &&
                        String(sale.unit || "").trim() === unit
                    ) {
                        return total + (Number(sale.quantity) || 0);
                    }

                    return total;
                }, 0);
            }

            if (usedQuantity <= 0) {
                usedQuantity = Math.abs(remaining);
            }

            const number = usedQuantity.toLocaleString("en-IN", {
                maximumFractionDigits: 4
            });

            const action = replacementBuy ? "edit" : "delete";

            return {
                valid: false,
                message:
                    `Cannot ${action} this purchase below ${number} ${unit} because they are already been ${reason}.`
            };
        }
    }

    return {
        valid: true,
        message: ""
    };
}





/* =========================================================
   UPDATE BUY 
========================================================= */

async function updateBuy(){

    try{

        const buyNo = document.getElementById("editBuyNo").value;

        const productName = document.getElementById("editBuyProduct").value;
        const unit = document.getElementById("editBuyUnit").value;

        const quantity = Number(document.getElementById("editBuyQuantity").value);
        const totalCost = Number(document.getElementById("editBuyCost").value);

        const buyDate = document.getElementById("editBuyDate").value;

        if(!productName || !unit || !quantity || quantity <= 0 || totalCost < 0 || !buyDate){
            return showMessage("Please enter valid purchase details.");
        }

        // GET ORIGINAL PURCHASE

        const oldBuyResponse = await fetch("/api/buys",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                action:"getBuy",
                buy_no:buyNo
            })
        });

        if(!oldBuyResponse.ok){
            throw new Error("Could not fetch original purchase.");
        }

        const oldBuyData = await oldBuyResponse.json();
        const oldBuy = oldBuyData[0];

        if(!oldBuy){
            return showMessage("Purchase record not found.");
        }

        // VALIDATE STOCK CHANGE

        const validation = await validateBuyStockChange(
            buyNo,
            oldBuy,
            {
                product_name:productName,
                unit:unit,
                quantity:quantity
            }
        );

        if(!validation.valid){
            return showMessage(validation.message);
        }

        // PASSWORD VERIFICATION

        if(!await verifyAccountPassword(
            "buy_edit",
            buyNo,
            "modify",
            {
                product_name:oldBuy.product_name,
                from_quantity:oldBuy.quantity,
                to_quantity:quantity,
                from_unit:oldBuy.unit,
                to_unit:unit,
                from_cost:Number(oldBuy.total_cost ?? 0),
                to_cost:totalCost
            }
        )){
            return;
        }

        // UPDATE PURCHASE

        const response = await fetch("/api/buys",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                action:"updateBuy",
                buy_no:buyNo,
                product_name:productName,
                unit:unit,
                quantity:quantity,
                total_cost:totalCost,
                buy_date:buyDate
            })
        });

        const result = await response.json();

        if(!response.ok){
            return showMessage(result.error || "Purchase update failed.");
        }

        showMessage("Purchase updated successfully.");

        closeBuyEditModal();

        await loadBuys();
        await loadProducts();

    }catch(error){

        console.error("UPDATE BUY ERROR:",error);

        showMessage("Could not validate stock. Purchase was not updated.");

    }

}






/* =========================================================
   DELETE BUY
========================================================= */


/* =========================================================
   DELETE BUY — CONVERSION-AWARE
========================================================= */

async function deleteBuy(buyNo){

    try{

        // GET PURCHASE TO DELETE

        const buyResponse = await fetch("/api/buys",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                action:"getBuy",
                buy_no:buyNo
            })
        });

        if(!buyResponse.ok){
            throw new Error("Could not fetch purchase.");
        }

        const buyData = await buyResponse.json();
        const buy = buyData[0];

        if(!buy){
            return showMessage("Purchase record not found.");
        }

        // VALIDATE STOCK AFTER DELETION

        const validation = await validateBuyStockChange(
            buyNo,
            buy,
            null
        );

        if(!validation.valid){
            return showMessage(validation.message);
        }

        // PASSWORD VERIFICATION

        if(!await verifyAccountPassword(
            "buy_delete",
            buyNo,
            "delete",
            {
                product_name:buy.product_name,
                from_quantity:buy.quantity,
                to_quantity:0,
                from_unit:buy.unit,
                to_unit:buy.unit,
                from_cost:Number(buy.total_cost ?? 0),
                to_cost:0
            }
        )){
            return;
        }

        // DELETE PURCHASE

        const response = await fetch("/api/buys",{
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body:JSON.stringify({
                action:"deleteBuy",
                buy_no:buyNo
            })
        });

        const result = await response.json();

        if(!response.ok){
            return showMessage(result.error || "Purchase deletion failed.");
        }

        showMessage("Purchase deleted successfully.");

        await loadBuys();
        await loadProducts();

    }catch(error){

        console.error("DELETE BUY ERROR:",error);

        showMessage("Could not validate stock. Purchase was not deleted.");

    }

}



/* =========================================================
   CANCEL EDIT BUY
========================================================= */

function cancelEditBuy(){

closeModal(
"editBuyForm"
);

}


