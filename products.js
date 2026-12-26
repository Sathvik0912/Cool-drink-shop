// claude baby
let addProductImagePickerInstance = null;
let editProductImagePickerInstance = null;
function toggleAddProduct(){

    const f = document.getElementById("addProductForm");

    if(f.style.display === "block"){
        closeAddProduct();
        return;
    }

    openModal("addProductForm");

    const holder = document.getElementById("addProductImagePicker");

    if(holder && typeof productImagePicker === "function"){
        holder.innerHTML = "";

        Promise.resolve(productImagePicker(""))
            .then(picker => {
                if(f.style.display !== "block") return;

                holder.innerHTML = "";
                addProductImagePickerInstance = picker;
                holder.appendChild(picker);
            })
            .catch(error => console.error("Image picker error:", error));
    }

document.querySelector("#addProductForm button[onclick='addProduct()']").focus();
}

function closeAddProduct(){

    closeModal("addProductForm");

    const holder = document.getElementById("addProductImagePicker");

    if(holder){
        holder.innerHTML = "";
    }

    addProductImagePickerInstance = null;
}


async function getLeadUnit(){

    try{

        const r=await fetch(
            "/api/products",
            {
                method:"POST",
                headers:{
                    "Content-Type":"application/json"
                },
                body:JSON.stringify({
                    action:"getLeadUnit"
                })
            }
        );

        const responseText=await r.text();

let data;

try{
    data=responseText ? JSON.parse(responseText) : [];
}catch(e){
    data=[];
}

if(!r.ok){

    console.error(
        "GET LEAD UNIT ERROR:",
        data
    );

    return "";
}

        if(data.length && data[0].unit){

            return data[0].unit.trim();

        }

        return "";

    }
    catch(e){

        console.error(
            "GET LEAD UNIT ERROR:",
            e
        );

        return "";

    }

}


async function uploadProductImage(imageData, originalFilename) {
    const response = await fetch("/api/product-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            imageData: imageData,
            filename: originalFilename
        })
    });

    const result = await response.json();

    if (!response.ok || !result.imageUrl) {
        console.error("PRODUCT IMAGE UPLOAD ERROR:", result);
        throw new Error(result.error || "Could not upload product image.");
    }

    return result.imageUrl;
}


/* =========================================================
   ADD PRODUCT (Doc 3 version: no cost, no default unit)
========================================================= */

async function addProduct(){

    const name = document.getElementById("productName").value.trim();

    if(!name){
        return showMessage("Please enter product name.");
    }

    try{

        /* CHECK DUPLICATE PRODUCT */
        const c = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "checkDuplicate",
                name: name
            })
        });

        const existing = await c.json();

        if(!c.ok){
            console.error("CHECK DUPLICATE ERROR:", existing);
            return showMessage("Could not check product.");
        }

        if(existing.length){
            return showMessage("Product already exists.");
        }

        /* UPLOAD PRODUCT IMAGE IF SELECTED */
        let imageUrl = null;

        const selectedImage =
            addProductImagePickerInstance?.getImage?.() || "";

        if(selectedImage.startsWith("data:image/")){
            try{
                const originalFilename =
                    addProductImagePickerInstance?.getFilename?.() || "";

                imageUrl = await uploadProductImage(
                    selectedImage,
                    originalFilename
                );
            }catch(error){
                return showMessage(
                    error.message || "Could not upload product image."
                );
            }
        }

        /* ADD PRODUCT WITHOUT DEFAULT UNIT OR COST */
        const r = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "add",
                name: name,
                image_url: imageUrl
            })
        });

        const responseText = await r.text();

        let result;

        try{
            result = responseText ? JSON.parse(responseText) : {};
        }catch(e){
            result = responseText;
        }

        if(!r.ok){
            console.error("ADD PRODUCT ERROR:", result);

            return showMessage(
                typeof result === "string"
                    ? result
                    : result.message ||
                      result.error ||
                      JSON.stringify(result)
            );
        }

        /* CLEAR FORM */
        document.getElementById("productName").value = "";

        closeAddProduct();

        showMessage("Product added successfully.", true);

        await loadProducts();
        await loadBuyProducts();
        await loadSaleProducts();

    }catch(error){

        console.error("ADD PRODUCT ERROR:", error);

        showMessage("Something went wrong while adding product.");

    }
}




/* =========================================================
   LOAD PRODUCTS
========================================================= */

async function loadProducts(){

const grid=
document.getElementById("productsGrid");

if(!grid)
return;

if(grid.dataset.loading === "true")
return;

grid.dataset.loading = "true";

try{

const response=await fetch(
    "/api/products",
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

const data=await response.json();

if(!response.ok){

console.error(
    "LOAD PRODUCTS ERROR:",
    data
);

return;

}

const products=data.products;
const buys=data.buys;
const sales=data.sales;
const conversions=data.conversions;
const productUnits=data.productUnits;


/* =========================================================
   BUILD STOCK
========================================================= */

const stock={};

products.forEach(p=>{

stock[p.name]={};

});


/* =========================================================
   ADD PURCHASED STOCK
========================================================= */

buys.forEach(b=>{

if(!stock[b.product_name])
stock[b.product_name]={};

if(!stock[b.product_name][b.unit])
stock[b.product_name][b.unit]=0;

stock[b.product_name][b.unit]+=
Number(b.quantity)||0;

});


/* =========================================================
   REMOVE SOLD STOCK
========================================================= */

sales.forEach(s=>{

if(!stock[s.item_name])
stock[s.item_name]={};

if(!stock[s.item_name][s.unit])
stock[s.item_name][s.unit]=0;

stock[s.item_name][s.unit]-=
Number(s.quantity)||0;

});


/* =========================================================
   APPLY CONVERSIONS
========================================================= */

conversions.forEach(c=>{

const product=
c.product_name;

const fromUnit=
c.from_unit;

const toUnit=
c.to_unit;

const fromQuantity=
Number(c.from_quantity)||0;

const toQuantity=
Number(c.to_quantity)||0;

if(!stock[product])
stock[product]={};


/* REMOVE SOURCE UNIT */

if(!stock[product][fromUnit])
stock[product][fromUnit]=0;

stock[product][fromUnit]-=
fromQuantity;


/* ADD TARGET UNIT */

if(!stock[product][toUnit])
stock[product][toUnit]=0;

stock[product][toUnit]+=
toQuantity;

});


/* =========================================================
   BUILD COST MAP
========================================================= */


const costs = {};

products.forEach(p => {
    costs[p.name] = {};
});

/* ADD ALL UNITS THAT EXIST GLOBALLY */
const allUnits = [
    ...new Set(productUnits.map(row => row.unit))
];

/* INITIALIZE EVERY PRODUCT WITH EVERY UNIT AT ₹0 */
/* INITIALIZE EVERY PRODUCT WITH EVERY UNIT AS UNAVAILABLE */
products.forEach(p => {
    allUnits.forEach(unit => {
        costs[p.name][unit] = null;
    });
});

/* APPLY SAVED UNIT COSTS */
/* APPLY SAVED UNIT COSTS FROM SUPABASE */
productUnits.forEach(row => {
    if (!costs[row.product_name]) {
        costs[row.product_name] = {};
    }

    costs[row.product_name][row.unit] =
        row.cost == null || row.cost === ""
            ? null
            : Number(row.cost);
});


/* =========================================================
   RENDER PRODUCTS
========================================================= */

const fragment = document.createDocumentFragment();const search=(
document.getElementById("productSearch")?.value||""
).trim().toLowerCase();


const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search)
);

/* =========================================================
   STOCK ALERT CHECK AND PRIORITY SORTING
========================================================= */

function productNeedsStockAlert(productName) {
    return productUnits.some(row => {
        if (row.product_name !== productName) {
            return false;
        }

        if (
            row.alert === null ||
            row.alert === undefined ||
            row.alert === ""
        ) {
            return false;
        }

        const alertLimit = Number(row.alert);

        if (!Number.isFinite(alertLimit) || alertLimit < 0) {
            return false;
        }

        // Remaining stock for this specific unit.
        const currentStock =
            Number(stock[productName]?.[row.unit] ?? 0);

        return currentStock <= alertLimit;
    });
}

/* Alert products first; preserve relative order within each group. */
const originalOrder = new Map(
    filtered.map((product, index) => [product.name, index])
);

filtered.sort((a, b) => {
    const aAlert = productNeedsStockAlert(a.name);
    const bAlert = productNeedsStockAlert(b.name);

    if (aAlert !== bAlert) {
        return aAlert ? -1 : 1;
    }

    return originalOrder.get(a.name) - originalOrder.get(b.name);
});

if (!filtered.length) {
    grid.innerHTML = "<p>No products found.</p>";
    return;
}



for (const product of filtered) {
const card=
document.createElement("div");



card.className = "product-card";

if (productNeedsStockAlert(product.name)) {
    card.classList.add("stock-alert");
}

card.style.position = "relative";
card.style.paddingBottom = "45px";


card.onclick=()=>{
    openProductCost(product.name);
};



/* PRODUCT IMAGE */

const imageBox = document.createElement("div");

imageBox.className = "product-image-box";
imageBox.style.width = "100%";
imageBox.style.height = "140px";
imageBox.style.display = "flex";
imageBox.style.alignItems = "center";
imageBox.style.justifyContent = "center";
imageBox.style.marginBottom = "12px";
imageBox.style.overflow = "hidden";


if (product.image_url) {
    try {
        const response = await fetch(
            "/api/check-image?path=" +
            encodeURIComponent(product.image_url),
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Image check failed");
        }

        const result = await response.json();

        if (result.exists) {
            const img = document.createElement("img");
            img.src = product.image_url;
            img.alt = product.name;
            img.style.maxWidth = "100%";
            img.style.maxHeight = "100%";
            img.style.objectFit = "contain";
            imageBox.appendChild(img);
        } else {
            imageBox.textContent = "Image not added";
        }
    } catch (error) {
        imageBox.textContent = "Image not added";
        console.error("Could not check product image:", error);
    }
} else {
    imageBox.textContent = "Image not added";
}

card.appendChild(imageBox);

/* PRODUCT NAME */

const nameHeading = document.createElement("h3");
nameHeading.textContent = product.name;
nameHeading.style.textAlign = "center";
nameHeading.style.margin = "10px 0";

card.appendChild(nameHeading);

/* =========================================================
   COST SECTION
========================================================= */


/* =========================================================
   COST, MRP AND GST SECTION
========================================================= */

const pricingRow = document.createElement("div");
pricingRow.style.display = "grid";
pricingRow.style.gridTemplateColumns = "1fr 1fr";
pricingRow.style.gap = "12px";
pricingRow.style.alignItems = "start";
pricingRow.style.width = "100%";

const costBox = document.createElement("div");
costBox.className = "product-cost";

const mrpGstBox = document.createElement("div");
mrpGstBox.className = "product-mrp-gst";

mrpGstBox.style.textAlign = "right";
mrpGstBox.style.overflowWrap = "anywhere";

const productCosts = costs[product.name] || {};
const costUnits = Object.keys(productCosts);

const productUnitRows = productUnits.filter(
    row => row.product_name === product.name
);

if (!costUnits.length) {
    const line = document.createElement("div");
    line.textContent = "No unit costs";
    costBox.appendChild(line);
} else {
    costUnits.forEach(unit => {
        const line = document.createElement("div");
        const cost = productCosts[unit];

        line.textContent =
            unit + " : " +
            (cost == null ? "Unavailable" : "₹" + cost.toFixed(2));

        costBox.appendChild(line);
    });
}

const mrpHeading = document.createElement("div");
mrpHeading.textContent = "MRP";
mrpHeading.style.fontWeight = "bold";
mrpGstBox.appendChild(mrpHeading);

const mrpGstUnits = costUnits.length
    ? costUnits
    : [...new Set(productUnitRows.map(row => row.unit))];

if (!mrpGstUnits.length) {
    const line = document.createElement("div");
    line.textContent = "No unit data";
    mrpGstBox.appendChild(line);
} else {
    mrpGstUnits.forEach(unit => {
        const row = productUnitRows.find(item => item.unit === unit);

        const mrpLine = document.createElement("div");
        const mrp = row?.mrp;

        mrpLine.textContent =
            unit + " : " +
            (mrp == null || mrp === ""
                ? "Not set"
                : "₹" + Number(mrp).toFixed(2));

        mrpGstBox.appendChild(mrpLine);

        const gstLine = document.createElement("div");
        const gst = row?.gst_percent;

        gstLine.textContent =
            "GST : " +
            (gst == null || gst === ""
                ? "Not set"
                : Number(gst).toFixed(2) + "%");

        gstLine.style.fontSize = "13px";
        gstLine.style.marginBottom = "8px";

        mrpGstBox.appendChild(gstLine);
    });
}

pricingRow.append(costBox, mrpGstBox);

/* =========================================================
   STOCK SECTION
========================================================= */

const stockBox = document.createElement("div");
stockBox.className = "product-stock";

const productStock = stock[product.name] || {};
const stockUnits = Object.keys(productStock);

if (!stockUnits.length) {
    stockBox.textContent = "No stock";
} else {
    stockUnits.forEach(unit => {
        const quantity = Number(productStock[unit]) || 0;

        if (quantity !== 0) {
            const line = document.createElement("div");
            line.textContent = unit + " : " + quantity;
            stockBox.appendChild(line);
        }
    });

    if (!stockBox.children.length) {
        stockBox.textContent = "No stock";
    }
}





/* =========================================================
   ACTION BUTTONS
========================================================= */


/* ALERT BUTTON */

const cb = document.createElement("button");

cb.className = "cart-btn";
cb.textContent = "🔔";
cb.title = "Set Stock Alert";

cb.onclick = async e => {
    e.stopPropagation();
    await openProductAlert(product.name);
};



/* EDIT BUTTON */

const eb=
document.createElement("button");

eb.className=
"edit-btn";

eb.textContent=
"✏️";

eb.title=
"Edit Product";

eb.onclick=e=>{

e.stopPropagation();

openEditProduct(product);

};


/* DELETE BUTTON */

const db=
document.createElement("button");

db.className=
"delete-btn";

db.textContent=
"🗑️";

db.title=
"Delete Product";

db.onclick=e=>{

e.stopPropagation();

deleteProduct(product.name);

};


const actions = document.createElement("div");
actions.className = "product-actions";
actions.append(cb, eb, db);

card.append(pricingRow, stockBox, actions);
fragment.appendChild(card);
}

// ADD THIS LINE HERE
grid.replaceChildren(fragment);
}
catch(e){

    console.error("LOAD PRODUCTS ERROR:", e);

}
finally{

    grid.dataset.loading = "false";

}

}
/* =========================================================
   SYNC EXISTING PRODUCTS TO PRODUCT_UNITS
========================================================= */
async function syncExistingProductUnits(){

    try{

        const r = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "syncExistingProductUnits"
            })
        });

        const result = await r.text();

        if(!r.ok){
            console.error(
                "SYNC EXISTING PRODUCT UNITS ERROR:",
                result
            );
            return false;
        }

        return true;

    }catch(error){

        console.error(
            "SYNC EXISTING PRODUCT UNITS ERROR:",
            error
        );

        return false;
    }
}

function searchProducts(){

loadProducts();

}

async function openEditProduct(product) {
    document.getElementById("editProductOriginalName").value = product.name;
    document.getElementById("editProductName").value = product.name;

    openModal("editProductForm");

    const holder = document.getElementById("editProductImagePicker");

    if (holder && typeof productImagePicker === "function") {
        holder.innerHTML = "";

        let currentImage = product.image_url || "";

        if (currentImage.startsWith("/images/")) {
            try {
                const response = await fetch(
                    "/api/check-image?path=" +
                    encodeURIComponent(currentImage) +
                    "&t=" + Date.now(),
                    { cache: "no-store" }
                );

                if (!response.ok) {
                    throw new Error("Image check failed: " + response.status);
                }

                const result = await response.json();

                if (result.exists === false) {
                    currentImage = "";
                }
            } catch (error) {
                console.error("Could not check product image:", error);
                currentImage = "";
            }
        }

        editProductImagePickerInstance =
            await productImagePicker(currentImage);

        holder.appendChild(editProductImagePickerInstance);
    } else {
        console.error("Edit Product image picker not found.");
    }
}

function cancelEditProduct() {
    closeModal("editProductForm");

    const holder = document.getElementById("editProductImagePicker");
    if (holder) holder.innerHTML = "";

    editProductImagePickerInstance = null;
}

async function updateProduct() {

const originalName=
document.getElementById(
"editProductOriginalName"
).value;

const name=
document.getElementById(
"editProductName"
).value.trim();

if(!originalName||!name){

return showMessage(
"Please enter product name."
);

}

try{

/* CHECK DUPLICATE PRODUCT */

if(name!==originalName){

const check=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"checkDuplicate",
            name:name
        })
    }
);

const existing=await check.json();

if(!check.ok){

console.error(existing);

return showMessage(
"Could not check product."
);

}

if(existing.length){

return showMessage(
"Product already exists."
);

}


}

/* PASSWORD */

/* PASSWORD */

if(!await verifyAccountPassword(
    "product_edit",
    0,
    "modify",
    {
        product_name: originalName,
        new_product_name: name
    }
)) return;


const updatePayload = {
    action:"updateProduct",
    oldName:originalName,
    newName:name
};

if(editProductImagePickerInstance?.imageChanged?.()){
    const selectedImage =
        editProductImagePickerInstance.getImage() || "";

    if(selectedImage.startsWith("data:image/")){
        try{
            const originalFilename =
    editProductImagePickerInstance?.getFilename?.() || "";

updatePayload.image_url =
    await uploadProductImage(
        selectedImage,
        originalFilename
    );
        }catch(error){
            return showMessage(
                error.message || "Could not upload product image."
            );
        }
    }else{
        updatePayload.image_url = null;
    }
}

/* UPDATE PRODUCT */

const r=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify(updatePayload)
    }
);

const result=await r.text();

if(!r.ok){

console.error(result);

return showMessage(
"Could not update product."
);

}

/* UPDATE PRODUCT UNIT NAMES */

const unitUpdate=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"updateProductUnits",
            oldName:originalName,
            newName:name
        })
    }
);

if(!unitUpdate.ok){

console.error(
"PRODUCT UNIT NAME UPDATE ERROR:",
await unitUpdate.text()
);

}

/* UPDATE BUYS PRODUCT NAME */

const buyUpdate=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"updateBuysProduct",
            oldName:originalName,
            newName:name
        })
    }
);

if(!buyUpdate.ok){

console.error(
"BUY PRODUCT NAME UPDATE ERROR:",
await buyUpdate.text()
);

}


/* UPDATE SALES PRODUCT NAME */

const saleUpdate=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"updateSalesProduct",
            oldName:originalName,
            newName:name
        })
    }
);

if(!saleUpdate.ok){

console.error(
"SALES PRODUCT NAME UPDATE ERROR:",
await saleUpdate.text()
);

}


/* UPDATE CONVERSIONS PRODUCT NAME */

const conversionUpdate=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"updateConversionsProduct",
            oldName:originalName,
            newName:name
        })
    }
);

if(!conversionUpdate.ok){

console.error(
"CONVERSION PRODUCT NAME UPDATE ERROR:",
await conversionUpdate.text()
);

}


/* UPDATE CART PRODUCT NAME */

if(typeof cartItems!=="undefined"){

cartItems.forEach(function(item){

if(item.product_name===originalName){

item.product_name=name;

}

});

if(typeof loadCart==="function"){

loadCart();

}

}


cancelEditProduct();

showMessage(
"Product updated successfully.",
true
);

await loadProducts();


}

catch(e){

console.error(
"UPDATE PRODUCT ERROR:",
e
);

showMessage(
"Something went wrong while updating product."
);

}

}



async function deleteProduct(name){

if(!confirm("Delete "+name+"?"))
return;

try{

/* LOAD ALL PRODUCT STOCK DATA */

const response=await fetch(
    "/api/products",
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

const data=await response.json();

if(!response.ok){

console.error(
"PRODUCT STOCK CHECK ERROR:",
data
);

return showMessage(
"Could not check product stock."
);

}

const buys=data.buys;
const sales=data.sales;
const conversions=data.conversions;


/* =========================================================
   BUILD STOCK BY UNIT
========================================================= */

const stock={};


/* BOUGHT */

buys.forEach(b=>{

if(b.product_name!==name)
return;

const unit=b.unit;

if(!stock[unit])
stock[unit]=0;

stock[unit]+=
Number(b.quantity)||0;

});


/* SOLD */

sales.forEach(s=>{

if(s.item_name!==name)
return;

const unit=s.unit;

if(!stock[unit])
stock[unit]=0;

stock[unit]-=
Number(s.quantity)||0;

});


/* CONVERSIONS */

conversions.forEach(c=>{

if(c.product_name!==name)
return;

const fromUnit=c.from_unit;
const toUnit=c.to_unit;

const fromQuantity=
Number(c.from_quantity)||0;

const toQuantity=
Number(c.to_quantity)||0;

if(!stock[fromUnit])
stock[fromUnit]=0;

if(!stock[toUnit])
stock[toUnit]=0;


/* REMOVE SOURCE */

stock[fromUnit]-=
fromQuantity;


/* ADD TARGET */

stock[toUnit]+=
toQuantity;

});


/* =========================================================
   CHECK REMAINING STOCK
========================================================= */

const remaining=[];

Object.keys(stock).forEach(unit=>{

const quantity=
Number(stock[unit])||0;

if(quantity>0){

remaining.push(
unit+
" : "+
quantity
);

}

});


if(remaining.length){

return showMessage(

"Cannot delete product. "+
name+
" still has stock: "+
remaining.join(", ")+
"."

);

}


/* =========================================================
   PASSWORD
========================================================= */

if(!await verifyAccountPassword(
    "product_delete",
    0,
    "delete",
    {
        product_name: name
    }
)) return;


/* =========================================================
   DELETE PRODUCT
========================================================= */

const r=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"deleteProduct",
            name:name
        })
    }
);

const result=await r.text();

if(!r.ok){

console.error(
"DELETE PRODUCT ERROR:",
result
);

return showMessage(
"Could not delete product. It may still have stock."
);

}


showMessage(
"Product deleted successfully.",
true
);

await loadProducts();

await loadBuyProducts();

await loadSaleProducts();

}

catch(e){

console.error(
"DELETE PRODUCT ERROR:",
e
);

showMessage(
"Something went wrong while deleting product."
);

}

}



/* =========================================================
   PRODUCT UNIT COST SYSTEM
========================================================= */

let globalUnit = "";

/* =========================================================
   LOAD GLOBAL UNIT FROM SUPABASE
========================================================= */

async function loadGlobalUnit(){

    try{

        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "loadGlobalUnit"
            }),
            cache: "no-store"
        });

        const responseText = await response.text();

        let data;

        try{
            data = responseText ? JSON.parse(responseText) : [];
        }catch(error){
            data = [];
        }

        if(!response.ok){
            console.error("LOAD GLOBAL UNIT ERROR:", data);
            return "";
        }

        globalUnit =
            data.length && data[0].setting_value
                ? data[0].setting_value.trim()
                : "";

        return globalUnit;

    }catch(error){

        console.error("LOAD GLOBAL UNIT ERROR:", error);

        return "";

    }

}


async function openProductCost(productName) {

    selectedCostProduct = productName;

    document.getElementById("productCostProduct").value = productName;
    document.getElementById("productCostProductDisplay").value = productName;

    openModal("productCostForm");

    await loadProductUnits(productName, "productCostUnit");

    const select = document.getElementById("productCostUnit");

    if (select && globalUnit) {

        const unitExists = [...select.options].some(
            option => option.value === globalUnit
        );

        if (unitExists) {
            select.value = globalUnit;
            await loadProductUnitCost(productName, globalUnit);
        } else {
            // Show the selected global unit even if it has no saved cost yet.
            const option = document.createElement("option");
            option.value = globalUnit;
            option.textContent = globalUnit;

            const addNewOption = select.querySelector(
                'option[value="__ADD_NEW__"]'
            );

            if (addNewOption) {
                select.insertBefore(option, addNewOption);
            } else {
                select.appendChild(option);
            }

            select.value = globalUnit;
            document.getElementById("productUnitCost").value = "";
        }
    }
}



function closeProductCost(){


closeModal("productCostForm");

selectedCostProduct = "";

const unitSelect = document.getElementById("productCostUnit");
const costInput = document.getElementById("productUnitCost");

if(unitSelect){
    unitSelect.value = "";
}

if(costInput){
    costInput.value = "";
}


}



async function loadProductUnitCost(productName, unit) {
    const costInput = document.getElementById("productUnitCost");
    const mrpInput = document.getElementById("productUnitMRP");
    const gstInput = document.getElementById("productUnitGST");

    if (!costInput) return;

    costInput.value = "";
    if (mrpInput) mrpInput.value = "";
    if (gstInput) gstInput.value = "";

    try {
        const r = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "loadUnitCost",
                productName: productName,
                unit: unit
            })
        });

        const data = await r.json();

        if (!r.ok) {
            console.error("LOAD UNIT COST ERROR:", data);
            return;
        }

        if (data.length > 0) {
            costInput.value =
                data[0].cost == null ? "" : data[0].cost;

            if (mrpInput) {
                mrpInput.value =
                    data[0].mrp == null ? "" : data[0].mrp;
            }

            if (gstInput) {
                gstInput.value =
                    data[0].gst_percent == null
                        ? ""
                        : data[0].gst_percent;
            }
        }
    } catch (e) {
        console.error("LOAD UNIT COST ERROR:", e);
    }
}


function openNewUnitPopup(){

    return new Promise(resolve=>{

        const modal=document.createElement("div");

        modal.style.position="fixed";
        modal.style.top="0";
        modal.style.left="0";
        modal.style.width="100%";
        modal.style.height="100%";
        modal.style.background="rgba(0,0,0,0.5)";
        modal.style.display="flex";
        modal.style.alignItems="center";
        modal.style.justifyContent="center";
        modal.style.zIndex="10000";

        modal.innerHTML=`
            <div style="
    position:relative;
    background:white;
    width:320px;
    padding:25px;
    border-radius:12px;
    box-shadow:0 10px 30px rgba(0,0,0,0.25);
">

    <button
        type="button"
        class="modal-close"
        
    >×</button>

    <h2 style="
        margin:0 0 20px 0;
        text-align:center;
    ">
        Add New Unit
    </h2>

                <input
                    id="newUnitPopupInput"
                    type="text"
                    placeholder="Enter unit name"
                    style="
                        width:100%;
                        padding:10px;
                        margin-bottom:15px;
                    "
                >

                <button
                    type="button"
                    class="add-button"
                    style="width:100%;"
                    id="saveNewUnitPopup"
                >
                    Add Unit
                </button>

                

            </div>
        `;
        document.body.appendChild(modal);

modal.onclick = function(e) {
if (e.target === modal) {
resolve(null);
modal.remove();
}
};
modal.querySelector(".modal-close").onclick = function() {
resolve(null);
modal.remove();
};

        const input=
            modal.querySelector("#newUnitPopupInput");

        input.focus();
        input.addEventListener("keydown", function(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        modal.querySelector("#saveNewUnitPopup").click();
    }
});

        modal.querySelector("#saveNewUnitPopup").onclick=()=>{
    resolve(input.value.trim());
    modal.remove();
};

    });

}
/* =========================================================
   ADD NEW GLOBAL UNIT
========================================================= */

async function productCostUnitChanged(){

const select=
document.getElementById(
"productCostUnit"
);

if(!select)
return;
const unit=
select.value;


if(unit==="__ADD_NEW__"){

const newUnit=await openNewUnitPopup();

if(newUnit===null){

    select.value="";

    return;

}
if(!newUnit){

select.value="";

return;

}


const cleanUnit=
newUnit.trim();


if(!cleanUnit){

select.value="";

return;

}


/* CHECK WHETHER THIS UNIT ALREADY EXISTS GLOBALLY */

const check=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"checkUnit",
            unit:cleanUnit
        })
    }
);

const existing=await check.json();


if(!check.ok){

console.error(
"GLOBAL UNIT CHECK ERROR:",
existing
);

return showMessage(
"Could not check unit."
);

}


if(existing.length){

showMessage(
"Unit already exists."
);


/* USE EXISTING UNIT */

select.value=cleanUnit;

await loadProductUnitCost(
selectedCostProduct,
cleanUnit
);

return;

}


/* =========================================================
   NEW UNIT DOES NOT EXIST
   CREATE IT FOR EVERY PRODUCT
========================================================= */

const productsResponse=await fetch(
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

const products=await productsResponse.json();


if(!productsResponse.ok){

console.error(
"LOAD PRODUCTS FOR UNIT ERROR:",
products
);

return showMessage(
"Could not load products."
);

}


if(!products.length){

return showMessage(
"No products found."
);

}


/* CREATE THE NEW UNIT FOR EVERY PRODUCT */

const rows = products.map(product => ({
    product_name: product.name,
    unit: cleanUnit,
    cost: null
}));


const insert=await fetch(
    "/api/products",
    {
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"createGlobalUnit",
            rows:rows
        })
    }
);

const insertResult=await insert.text();

if(!insert.ok){

    console.error(
        "CREATE GLOBAL UNIT ERROR:",
        insertResult
    );

    return showMessage(
        "Could not create new unit."
    );

}


/* ADD UNIT TO CURRENT DROPDOWN */

const option=
document.createElement("option");


option.value=cleanUnit;

option.textContent=cleanUnit;


const addOption=
select.querySelector(
'option[value="__ADD_NEW__"]'
);


if(addOption){

select.insertBefore(
option,
addOption
);

}

else{

select.appendChild(option);

}


select.value=cleanUnit;


/* NEW UNIT COST FOR CURRENT PRODUCT STARTS AT 0 */

document.getElementById(
"productUnitCost"
).value="";


/* REFRESH ALL PRODUCT DROPDOWNS IF THEY EXIST */

/* REFRESH BUY UNIT DROPDOWNS */

if(typeof loadBuyProducts === "function"){

    await loadBuyProducts();

}


/* REFRESH SALES UNIT DROPDOWNS */

if(typeof loadSaleProducts === "function"){

    await loadSaleProducts();

}


/* REFRESH CART PRODUCTS */

if(typeof loadCartProducts === "function"){

    await loadCartProducts();

}


/* REFRESH PRODUCT CARDS */

await loadProducts();


showMessage(
cleanUnit+
" added for all products.",
true
);

return;

}


/* LOAD SELECTED UNIT COST */

if(unit){

await loadProductUnitCost(
selectedCostProduct,
unit
);

}

}



/* =========================================================
   SAVE PRODUCT UNIT COST
========================================================= */


async function saveProductUnitCost() {

    const productName =
        document.getElementById(
            "productCostProduct"
        ).value.trim();

    const unit =
        document.getElementById(
            "productCostUnit"
        ).value.trim();

    const costValue =
        document.getElementById(
            "productUnitCost"
        ).value.trim();

    const mrpValue =
        document.getElementById(
            "productUnitMRP"
        ).value.trim();

    const gstValue =
        document.getElementById(
            "productUnitGST"
        ).value.trim();

    const cost = Number(costValue);
    const mrp = mrpValue === "" ? null : Number(mrpValue);
    const gst = gstValue === "" ? null : Number(gstValue);

    if (!productName) {
        return showMessage(
            "Product not selected."
        );
    }

    if (!unit || unit === "__ADD_NEW__") {
        return showMessage(
            "Please select a unit."
        );
    }

    if (costValue === "" || !Number.isFinite(cost) || cost < 0) {
        return showMessage(
            "Please enter a valid cost."
        );
    }

    if (
        mrpValue !== "" &&
        (!Number.isFinite(mrp) || mrp < 0)
    ) {
        return showMessage(
            "Please enter a valid MRP."
        );
    }

    if (
        gstValue !== "" &&
        (!Number.isFinite(gst) || gst < 0 || gst > 100)
    ) {
        return showMessage(
            "GST must be between 0 and 100."
        );
    }

    try {

        /* CHECK PRODUCT + UNIT */

        const check = await fetch(
            "/api/products",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    action: "checkProductUnit",
                    productName: productName,
                    unit: unit
                })
            }
        );

        const existing = await check.json();

        if (!check.ok) {
            console.error(
                "CHECK UNIT COST ERROR:",
                existing
            );

            return showMessage(
                "Could not check unit cost."
            );
        }

        /* UPDATE EXISTING UNIT */

        if (existing.length) {

            const id = existing[0].id;

            const update = await fetch(
                "/api/products",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        action: "updateUnitCost",
                        id: id,
                        cost: cost,
                        mrp: mrp,
                        gst_percent: gst
                    })
                }
            );

            const updateResult = await update.text();

            if (!update.ok) {
                console.error(
                    "UPDATE UNIT COST ERROR:",
                    updateResult
                );

                return showMessage(
                    "Could not update unit cost, MRP and GST."
                );
            }
        }

        /* INSERT NEW UNIT */

        else {

            const insert = await fetch(
                "/api/products",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        action: "insertUnitCost",
                        productName: productName,
                        unit: unit,
                        cost: cost,
                        mrp: mrp,
                        gst_percent: gst
                    })
                }
            );

            const insertResult = await insert.text();

            if (!insert.ok) {
                console.error(
                    "INSERT UNIT COST ERROR:",
                    insertResult
                );

                return showMessage(
                    "Could not save unit cost, MRP and GST."
                );
            }
        }

        /* KEEP PRODUCTS LEAD UNIT COST IN SYNC */

        const leadUnit = await getLeadUnit();

        if (unit === leadUnit) {

            const pr = await fetch(
                "/api/products",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        action: "updateLeadProductCost",
                        productName: productName,
                        cost: cost
                    })
                }
            );

            if (!pr.ok) {
                console.error(
                    "LEAD UNIT COST SYNC ERROR:",
                    await pr.text()
                );
            }
        }

        showMessage(
            "Cost, MRP and GST saved successfully.",
            true
        );

        closeProductCost();

        await loadProducts();

        const select =
            document.getElementById(
                "productCostUnit"
            );

        if (select) {
            select.value = unit;
        }

    } catch (e) {

        console.error(
            "SAVE UNIT COST ERROR:",
            e
        );

        showMessage(
            "Something went wrong while saving cost, MRP and GST."
        );
    }
}




/* =========================================================
   LOAD GLOBAL PRODUCT UNITS
========================================================= */

async function loadProductUnits(productName,selectId){

    const select=document.getElementById(selectId);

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

        if(!r.ok){

            console.error(
                "LOAD UNITS ERROR:",
                await r.text()
            );

            return;
        }

        const units=await r.json();

        const current=select.value;

        select.innerHTML="";

        const defaultOption=document.createElement("option");

        defaultOption.value="";
        defaultOption.textContent="Select Unit";

        select.appendChild(defaultOption);

        const uniqueUnits=[
    ...new Set(
        units
            .map(x=>x.unit)
            .filter(Boolean)
    )
];

        uniqueUnits.forEach(unit=>{

            const option=document.createElement("option");

            option.value=unit;
            option.textContent=unit;

            select.appendChild(option);

        });

        if(selectId==="productCostUnit"){

            const addOption=document.createElement("option");

            addOption.value="__ADD_NEW__";
            addOption.textContent="+ Add New Unit";

            select.appendChild(addOption);

        }

        if(
    current &&
    [...select.options].some(
        option => option.value === current
    )
){
    select.value = current;
}
else if(
    globalUnit &&
    [...select.options].some(
        option => option.value === globalUnit
    )
){
    select.value = globalUnit;
}

    }catch(error){

        console.error(
            "LOAD PRODUCT UNITS ERROR:",
            error
        );

    }

}
document.getElementById("productCostForm")?.addEventListener(
    "keydown",
    function(e){
        if(e.key==="Enter"){
            e.preventDefault();
            saveProductUnitCost();
        }
    }
);

async function removeUnitType(){

const select=document.getElementById("deleteUnitSelect");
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

        if(!r.ok){

            console.error(
                "LOAD UNITS ERROR:",
                await r.text()
            );

            return;
        }

        const units=await r.json();

        select.innerHTML="";

        const defaultOption=document.createElement("option");

        defaultOption.value="";
        defaultOption.textContent="Select Unit";

        select.appendChild(defaultOption);

        const uniqueUnits=[
            ...new Set(
                units
                    .map(x=>x.unit)
                    .filter(Boolean)
            )
        ];

        uniqueUnits.forEach(unit=>{

            const option=document.createElement("option");

            option.value=unit;
            option.textContent=unit;

            select.appendChild(option);

        });

    }catch(error){

        console.error(
            "REMOVE UNIT LOAD ERROR:",
            error
        );

    }

}


function closeDeleteUnitModal(){

    const modal =
        document.getElementById(
            "deleteUnitModal"
        );

    if(modal){

        modal.style.display =
            "none";

    }

}

async function openDeleteUnitModal(){

    let modal=document.getElementById("deleteUnitModal");

    if(!modal){

        modal=document.createElement("div");

        modal.id="deleteUnitModal";

        modal.style.position="fixed";
        modal.style.top="0";
        modal.style.left="0";
        modal.style.width="100%";
        modal.style.height="100%";
        modal.style.background="rgba(0,0,0,0.5)";
        modal.style.display="flex";
        modal.style.alignItems="center";
        modal.style.justifyContent="center";
        modal.style.zIndex="9999";

        modal.innerHTML=`


<div style="
    position:relative;
    background:white;
    width:320px;
    padding:25px;
    border-radius:12px;
    box-shadow:0 10px 30px rgba(0,0,0,0.25);
">

    <button
        type="button"
        class="modal-close"
        onclick="closeDeleteUnitModal()"
    >×</button>

    <h2 style="
        margin:0 0 20px 0;
        text-align:center;
    ">
        Delete Unit
    </h2>

                <select
                    id="deleteUnitSelect"
                    style="
                        width:100%;
                        padding:10px;
                        margin-bottom:15px;
                    "
                >
                    <option value="">
                        Select Unit
                    </option>
                </select>

                <button
    type="button"
    class="delete-btn"
    style="
        width:100%;
        padding:10px;
        border:none;
        border-radius:6px;
        cursor:pointer;
    "
    onclick="deleteSelectedUnit()"
>
                    Delete Unit
                </button>

                

            </div>
        `;

        document.body.appendChild(modal);
        modal.onclick = function(e){
    if(e.target === modal){
        closeDeleteUnitModal();
    }
};
    }

    await removeUnitType();

    const select = document.getElementById("deleteUnitSelect");

if (select && !select.dataset.enterListenerAdded) {
    select.dataset.enterListenerAdded = "true";

    select.addEventListener("keydown", function(e) {
        if (e.key === "Enter") {
            e.preventDefault();
            deleteSelectedUnit();
        }
    });
}

    modal.style.display="flex";
}



async function deleteSelectedUnit(){

    const select = document.getElementById("deleteUnitSelect");

    if(!select) return;

    const unit = select.value;

    if(!unit){
        return showMessage("Please select a unit.");
    }

    try{

        const loadResponse = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "load"
            }),
            cache: "no-store"
        });

        if(!loadResponse.ok){
            console.error("LOAD DATA ERROR:", await loadResponse.text());
            return showMessage("Could not load product data.");
        }

        const data = await loadResponse.json();

        const buys = data.buys || [];
        const sales = data.sales || [];
        const conversions = data.conversions || [];

        // Collect every product associated with this unit.
        const productNames = new Set();

        buys.forEach(buy => {
            if(buy.unit === unit && buy.product_name){
                productNames.add(buy.product_name);
            }
        });

        sales.forEach(sale => {
            if(sale.unit === unit && sale.item_name){
                productNames.add(sale.item_name);
            }
        });

        conversions.forEach(conversion => {
            if(
                conversion.from_unit === unit ||
                conversion.to_unit === unit
            ){
                if(conversion.product_name){
                    productNames.add(conversion.product_name);
                }
            }
        });

        // Calculate remaining stock for this unit per product.
        const productsWithStock = [];

        for(const productName of productNames){

            let stock = 0;

            buys.forEach(buy => {
                if(
                    buy.product_name === productName &&
                    buy.unit === unit
                ){
                    stock += Number(buy.quantity) || 0;
                }
            });

            sales.forEach(sale => {
                if(
                    sale.item_name === productName &&
                    sale.unit === unit
                ){
                    stock -= Number(sale.quantity) || 0;
                }
            });

            conversions.forEach(conversion => {
                if(conversion.product_name !== productName) return;

                if(conversion.from_unit === unit){
                    stock -= Number(conversion.from_quantity) || 0;
                }

                if(conversion.to_unit === unit){
                    stock += Number(conversion.to_quantity) || 0;
                }
            });

            if(stock > 0){
                productsWithStock.push(
                    productName + ": " + stock + " " + unit
                );
            }
        }

        if(productsWithStock.length){
            return showMessage(
                "Cannot delete unit. Stock still exists: " +
                productsWithStock.join(", ") + "."
            );
        }

        // Verify password only after the stock check.
        const verified = await verifyAccountPassword(
            "unit_delete",
            unit,
            "delete this unit"
        );

        if(!verified) return;

        const deleteResponse = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "deleteUnit",
                unit: unit
            })
        });

        const deleteText = await deleteResponse.text();

        if(!deleteResponse.ok){
            console.error("DELETE UNIT ERROR:", deleteText);
            return showMessage("Could not delete unit.");
        }

        showMessage("Unit deleted successfully.", true);

        closeDeleteUnitModal();

        await loadProductUnits("", "productCostUnit");
        await removeUnitType();
        await loadProducts();
        await loadBuyProducts();
        await loadSaleProducts();

    }catch(error){

        console.error("DELETE UNIT ERROR:", error);

        showMessage("Could not delete unit.");
    }
}



/* =========================================================
   UNIT BUTTON
========================================================= */

function addRemoveUnitTypeButton(){

    const addButton =
        document.querySelector(
            '#productsSection .section-header .add-button'
        );

    if(!addButton){
        return false;
    }

    if(document.getElementById("unitTypeButton")){
        return true;
    }

    const button =
        document.createElement("button");

    button.id =
        "unitTypeButton";

    button.className =
        "add-button";

    button.textContent =
        "Unit";

    button.type =
        "button";

    button.style.marginLeft =
        "10px";

    button.onclick =
        function(){

            openUnitActionModal();

        };

    addButton.parentNode.insertBefore(
        button,
        addButton
    );

    return true;
}




/* =========================================================
   WAIT UNTIL PAGE IS LOADED
========================================================= */

window.addEventListener("load",function(){

    addRemoveUnitTypeButton();

});
// =============================
// UNIT ACTION POPUP
// =============================

function openUnitActionModal(){

    let modal =
        document.getElementById("unitActionModal");

    if(!modal){

        modal =
            document.createElement("div");

        modal.id =
            "unitActionModal";

        modal.style.position = "fixed";
        modal.style.top = "0";
        modal.style.left = "0";
        modal.style.width = "100%";
        modal.style.height = "100%";
        modal.style.background = "rgba(0,0,0,0.5)";
        modal.style.display = "flex";
        modal.style.alignItems = "center";
        modal.style.justifyContent = "center";
        modal.style.zIndex = "9998";

        modal.innerHTML = `
    <div style="
    position:relative;
    background:white;
    width:320px;
    padding:25px;
    border-radius:12px;
    text-align:center;
    box-shadow:0 10px 30px rgba(0,0,0,0.25);
">

        <button
    type="button"
    class="modal-close"
    onclick="closeUnitActionModal()"
    style="display:block; position:absolute; top:10px; right:12px; z-index:10;"
>×</button>

        <h2 style="margin:0 0 20px 0;">
            Unit
        </h2>

                <button 
    type="button" 
    class="add-button" 
    style="
        width:100%; 
        margin-bottom:10px;
    " 
    onclick="
        closeUnitActionModal(); 
        openSelectGlobalUnitModal();
    "
> 
    Select Global Unit 
</button>

                <button
                    type="button"
                    class="add-button"
                    style="width:100%; margin-bottom:10px;"
                    onclick="
    closeUnitActionModal();
    openGlobalAddUnitPopup();
">
                    Add Unit
                </button>

                <button
    type="button"
    class="add-button"
    style="width:100%; margin-bottom:10px;"
    onclick="
        closeUnitActionModal();
        openEditUnitModal();
    "
>
    Edit Unit
</button>

                <button
                    type="button"
                    class="add-button"
                    style="width:100%;"
                    onclick="
    closeUnitActionModal();
    openDeleteUnitModal();
">
                    Delete Unit
                </button>

                

            </div>
        `;

        document.body.appendChild(modal);
        modal.onclick = function(e){
    if(e.target === modal){
        closeUnitActionModal();
    }
};
    }

    modal.style.display = "flex";
}



function closeUnitActionModal(){

    const modal =
        document.getElementById("unitActionModal");

    if(modal){

        modal.style.display = "none";

    }

}

async function openGlobalAddUnitPopup(){

    const newUnit=await openNewUnitPopup();

    if(newUnit===null){
        return;
    }

    const cleanUnit=newUnit.trim();

    if(!cleanUnit){
        return showMessage("Please enter a unit.");
    }

    const check=await fetch("/api/products",{
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"checkUnit",
            unit:cleanUnit
        })
    });

    const existing=await check.json();

    if(!check.ok){
        return showMessage("Could not check unit.");
    }

    if(existing.length){
        return showMessage("Unit already exists.");
    }

    const productsResponse=await fetch("/api/products",{
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"loadProductNames"
        })
    });

    const products=await productsResponse.json();

    if(!productsResponse.ok){
        return showMessage("Could not load products.");
    }

    if(!products.length){
        return showMessage("No products found.");
    }

    
const rows = products.map(product => ({
    product_name: product.name,
    unit: cleanUnit,
    cost: null
}));

    const insert=await fetch("/api/products",{
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify({
            action:"createGlobalUnit",
            rows:rows
        })
    });

    if(!insert.ok){
        return showMessage("Could not add unit.");
    }

    await loadProductUnits("", "productCostUnit");
    await removeUnitType();


    await loadProducts();

    showMessage(
        cleanUnit+" added for all products.",
        true
    );
}

async function openSelectGlobalUnitModal(){ 
 
    let modal = 
        document.getElementById( 
            "selectGlobalUnitModal" 
        ); 
 
    if(!modal){ 
 
        modal = 
            document.createElement("div"); 
 
        modal.id = 
            "selectGlobalUnitModal"; 
 
        modal.style.position = 
            "fixed"; 
 
        modal.style.top = 
            "0"; 
 
        modal.style.left = 
            "0"; 
 
        modal.style.width = 
            "100%"; 
 
        modal.style.height = 
            "100%"; 
 
        modal.style.background = 
            "rgba(0,0,0,0.5)"; 
 
        modal.style.display = 
            "flex"; 
 
        modal.style.alignItems = 
            "center"; 
 
        modal.style.justifyContent = 
            "center"; 
 
        modal.style.zIndex = 
            "9999"; 
 
            
modal.innerHTML = `
    <div style="
        position:relative;
        background:white;
        width:320px;
        max-height:80vh;
        padding:25px;
        border-radius:12px;
        box-shadow:0 10px 30px rgba(0,0,0,0.25);
    ">

        <button
            type="button"
            class="modal-close"
            onclick="closeSelectGlobalUnitModal()"
        >×</button>

        <h2 style="
            margin:0 0 20px 0;
            text-align:center;
        ">
            Select Global Unit
        </h2>
                <div 
                    id="globalUnitList" 
                    style=" 
                        max-height:300px; 
                        overflow-y:auto; 
                    " 
                ></div> 
 
                <button 
                    type="button" 
                    class="add-button" 
                    style=" 
                        width:100%; 
                        margin-top:15px; 
                    " 
                    onclick=" 
                        saveGlobalUnit(); 
                    " 
                > 
                    Save 
                </button> 
 
                 
 
            </div> 
        `; 
 
        document.body.appendChild(modal); 
        modal.onclick = function(e){
    if(e.target === modal){
        closeSelectGlobalUnitModal();
    }
};
 
    } 
 
    const list = 
        document.getElementById( 
            "globalUnitList" 
        ); 
 
    list.innerHTML = 
        "Loading..."; 
 
    try{ 
 
        const r = 
            await fetch( 
                "/api/products", 
                { 
                    method:"POST", 
                    headers:{ 
                        "Content-Type": 
                            "application/json" 
                    }, 
                    body:JSON.stringify({ 
                        action:"loadUnits" 
                    }) 
                } 
            ); 
 
        if(!r.ok){ 
 
            list.innerHTML = 
                "Failed to load units."; 
 
            return; 
 
        } 
 
        const units = 
            await r.json(); 
 
        const uniqueUnits = [ 
            ...new Set( 
                units 
                    .map(x=>x.unit) 
                    .filter(Boolean) 
            ) 
        ]; 
 
        list.innerHTML = ""; 
 
        uniqueUnits.forEach(unit=>{ 
 
            const row = 
                document.createElement("label"); 
 
            row.style.display = 
                "flex"; 
 
            row.style.alignItems = 
                "center"; 
 
            row.style.justifyContent = 
                "space-between"; 
 
            row.style.padding = 
                "12px"; 
 
            row.style.borderBottom = 
                "1px solid #eee"; 
 
            row.style.cursor = 
                "pointer"; 
 
            const name = 
                document.createElement("span"); 
 
            name.textContent = 
                unit; 
 
            const checkbox = 
                document.createElement("input"); 
 
            checkbox.type = 
                "checkbox"; 
 
            checkbox.value = 
                unit; 
 
            checkbox.checked = 
                unit === globalUnit; 
 
            checkbox.onchange = 
                function(){ 
 
                    if(this.checked){ 
 
                        document 
                            .querySelectorAll( 
                                '#globalUnitList input[type="checkbox"]' 
                            ) 
                            .forEach(cb=>{ 
 
                                if(cb !== this){ 
 
                                    cb.checked = 
                                        false; 
 
                                } 
 
                            }); 
 
                    } 
 
                }; 
 
            row.appendChild(name); 
            row.appendChild(checkbox); 
 
            list.appendChild(row); 
 
        }); 
 
    } 
    catch(error){ 
 
        console.error( 
            "LOAD GLOBAL UNITS ERROR:", 
            error 
        ); 
 
        list.innerHTML = 
            "Failed to load units."; 
 
    } 
 
    modal.style.display = 
        "flex"; 
 
}

async function saveGlobalUnit(){

    const selected = document.querySelector(
        '#globalUnitList input[type="checkbox"]:checked'
    );

    if(!selected){
        return showMessage("Please select a global unit.");
    }

    const selectedUnit = selected.value.trim();

    if(!selectedUnit){
        return showMessage("Please select a global unit.");
    }

    try{

        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "saveGlobalUnit",
                setting_value: selectedUnit
            })
        });

        const responseText = await response.text();

        let result;

        try{
            result = responseText ? JSON.parse(responseText) : {};
        }catch(error){
            result = responseText;
        }

        if(!response.ok){

            console.error("SAVE GLOBAL UNIT ERROR:", result);

            return showMessage(
                "Could not save global unit. Please try again."
            );

        }

        globalUnit = selectedUnit;

        closeSelectGlobalUnitModal();

        showMessage(
            globalUnit + " is now the global unit.",
            true
        );

        /* Refresh dependent displays */
        await loadProducts();

    }catch(error){

        console.error("SAVE GLOBAL UNIT ERROR:", error);

        showMessage("Could not save global unit. Please try again.");

    }

}

function closeSelectGlobalUnitModal(){ 
 
    const modal = 
        document.getElementById( 
            "selectGlobalUnitModal" 
        ); 
 
    if(modal){ 
 
        modal.style.display = 
            "none"; 
 
    } 
 
}


/* =========================================================
   EDIT UNIT MODAL
========================================================= */

async function openEditUnitModal(){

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

        if(!r.ok){

            console.error(
                "LOAD UNITS ERROR:",
                await r.text()
            );

            return;
        }

        const units=await r.json();

        const select=document.getElementById(
            "editUnitSelect"
        );

        if(!select)
            return;

        select.innerHTML="";

        const defaultOption=
            document.createElement("option");

        defaultOption.value="";
        defaultOption.textContent=
            "Select Unit";

        select.appendChild(defaultOption);

        const uniqueUnits=[
            ...new Set(
                units
                    .map(x=>x.unit)
                    .filter(Boolean)
            )
        ];

        uniqueUnits.forEach(unit=>{

            const option=
                document.createElement("option");

            option.value=unit;
            option.textContent=unit;

            select.appendChild(option);

        });

        // Open the existing modal
        const modal=
            document.getElementById("editUnitModal");

        
if(modal){
    modal.style.display="flex";

    modal.onclick = function(e){
        if(e.target === modal){
            closeEditUnitModal();
        }
    };

    const input = document.getElementById("editUnitInput");

    if(input && !input.dataset.enterListenerAdded){
        input.dataset.enterListenerAdded = "true";

        input.addEventListener("keydown", function(e){
            if(e.key === "Enter"){
                e.preventDefault();
                editUnitType();
            }
        });
    }
}


    }catch(error){

        console.error(
            "OPEN EDIT UNIT ERROR:",
            error
        );

    }

}


/* =========================================================
   CLOSE EDIT UNIT MODAL
========================================================= */

function closeEditUnitModal(){

    const modal =
        document.getElementById("editUnitModal");

    if(modal){

        modal.style.display =
            "none";

    }

}


async function editUnitType(){

    const select = document.getElementById("editUnitSelect");
    const input = document.getElementById("editUnitInput");

    if(!select || !input)
        return;

    const oldUnit = select.value;
    const newUnit = input.value.trim();

    if(!oldUnit)
        return showMessage("Please select a unit.");

    if(!newUnit)
        return showMessage("Please enter a new unit.");

    if(oldUnit === newUnit)
        return showMessage("New unit must be different.");

    try{

        // CHECK DUPLICATE UNIT

        const check = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "checkUnit",
                unit: newUnit
            })
        });

        if(!check.ok){
            console.error("CHECK UNIT ERROR:", await check.text());
            return showMessage("Could not check the new unit.");
        }

        const duplicate = await check.json();

        if(duplicate.length){
            return showMessage("This unit already exists.");
        }

        // PASSWORD VERIFICATION AND AUDIT LOGGING
        // Preserve the existing verification flow.

        const verified = await verifyAccountPassword(
            "unit_edit",
            oldUnit,
            "edit this unit",
            {
                from_unit: oldUnit,
                to_unit: newUnit
            }
        );

        if(!verified)
            return;

        // UPDATE PRODUCT UNITS

        const updateUnit = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "updateUnit",
                oldUnit: oldUnit,
                newUnit: newUnit
            })
        });

        if(!updateUnit.ok){
            console.error("UPDATE UNIT ERROR:", await updateUnit.text());
            return showMessage("Could not update the unit.");
        }

        // UPDATE BUYS

        const updateBuys = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "updateBuysUnit",
                oldUnit: oldUnit,
                newUnit: newUnit
            })
        });

        if(!updateBuys.ok){
            console.error("UPDATE BUYS UNIT ERROR:", await updateBuys.text());
            return showMessage("Could not update buy records.");
        }

        // UPDATE SALES

        const updateSales = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "updateSalesUnit",
                oldUnit: oldUnit,
                newUnit: newUnit
            })
        });

        if(!updateSales.ok){
            console.error("UPDATE SALES UNIT ERROR:", await updateSales.text());
            return showMessage("Could not update sales records.");
        }

        // UPDATE CART UNIT

        const cartUnitResponse = await fetch("/api/sales", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "renameCartUnit",
                oldUnit: oldUnit,
                newUnit: newUnit
            })
        });

        if(!cartUnitResponse.ok){
            console.error("RENAME CART UNIT ERROR:", await cartUnitResponse.text());
            return showMessage("Could not update Cart records.");
        }

        // UPDATE CONVERSIONS — FROM UNIT

        const updateFrom = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "updateConversionsFromUnit",
                oldUnit: oldUnit,
                newUnit: newUnit
            })
        });

        if(!updateFrom.ok){
            console.error("UPDATE CONVERSIONS FROM ERROR:", await updateFrom.text());
            return showMessage("Could not update conversions.");
        }

        // UPDATE CONVERSIONS — TO UNIT

        const updateTo = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "updateConversionsToUnit",
                oldUnit: oldUnit,
                newUnit: newUnit
            })
        });

        if(!updateTo.ok){
            console.error("UPDATE CONVERSIONS TO ERROR:", await updateTo.text());
            return showMessage("Could not update conversions.");
        }

        // SUCCESS

        showMessage("Unit updated successfully", true);

        closeEditUnitModal();
        input.value = "";

        await loadProductUnits("", "productCostUnit");
        await removeUnitType();
        await loadProducts();

        if(typeof loadBuyProducts === "function")
            await loadBuyProducts();

        if(typeof loadSaleProducts === "function")
            await loadSaleProducts();

        if(typeof loadCartProducts === "function")
            await loadCartProducts();

        if(typeof loadSavedCart === "function")
            await loadSavedCart();

        if(typeof loadCart === "function")
            await loadCart();

    }catch(error){

        console.error("EDIT UNIT ERROR:", error);

        showMessage("Could not update unit.");

    }

}



document.addEventListener("keydown", function (e) {
    const modal = document.getElementById("addProductForm").style.display === "block"
        ? document.getElementById("addProductForm")
        : document.getElementById("editProductForm").style.display === "block"
            ? document.getElementById("editProductForm")
            : null;

    if (!modal) return;

    const elements = Array.from(
        modal.querySelectorAll(
            'input:not([type="hidden"]):not([disabled]), button:not([disabled])'
        )
    ).filter(el => el.offsetParent !== null);

    if (!elements.length) return;

    const current = elements.indexOf(document.activeElement);
    if (current === -1) return;

    let next = current;

    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        next = (current + 1) % elements.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        next = (current - 1 + elements.length) % elements.length;
    } else {
        return;
    }

    e.preventDefault();
    elements[next].focus();
});

// Automatically refresh the edit image when returning to the tab
document.addEventListener("visibilitychange", async function () {

if (document.visibilityState !== "visible") return;

const modal = document.getElementById("editProductForm");

if (!modal || modal.style.display !== "block") return;

if (!editProductImagePickerInstance) return;

const originalName =
    document.getElementById("editProductOriginalName")?.value;

if (!originalName) return;

try {
    const response = await fetch("/api/products", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action: "load"
        }),
        cache: "no-store"
    });

    if (!response.ok) return;

    const data = await response.json();

    const product = data.products?.find(
        p => p.name === originalName
    );

    if (!product?.image_url) return;

    const check = await fetch(
        "/api/check-image?path=" +
        encodeURIComponent(product.image_url) +
        "&t=" + Date.now(),
        { cache: "no-store" }
    );

    if (!check.ok) return;

    const result = await check.json();

    if (!result.exists) {
        const holder =
            document.getElementById("editProductImagePicker");

        if (holder) {
            holder.innerHTML = "";
        }

        editProductImagePickerInstance = null;

        editProductImagePickerInstance =
            await productImagePicker("");

        if (
            document.visibilityState === "visible" &&
            modal.style.display === "block" &&
            holder
        ) {
            holder.appendChild(editProductImagePickerInstance);
        }
    }

} catch (error) {
    console.error("EDIT IMAGE REFRESH ERROR:", error);
}

});

/* PREVENT ENTERING e OR E IN COST AND QUANTITY FIELDS */
document.addEventListener("keydown", function(e) {

    if (
        (e.key === "e" || e.key === "E") &&
        e.target.matches('input') &&
        /cost|quantity|qty/i.test(
            (e.target.name || "") + " " +
            (e.target.id || "") + " " +
            (e.target.placeholder || "")
        )
    ) {
        e.preventDefault();
    }

});

/* =========================================================
   INITIALIZE GLOBAL UNIT FROM SUPABASE
========================================================= */

window.addEventListener("load", async function(){

    await loadGlobalUnit();

});


/* =========================================================
   PRODUCT UNIT STOCK ALERT
========================================================= */

let selectedAlertProduct = "";

async function openProductAlert(productName) {
    selectedAlertProduct = productName;

    const productInput = document.getElementById("productAlertProduct");
    const productDisplay = document.getElementById("productAlertProductDisplay");
    const alertInput = document.getElementById("productUnitAlert");
    const unitSelect = document.getElementById("productAlertUnit");

    if (!productInput || !productDisplay || !alertInput || !unitSelect) {
        console.error("Stock Alert form elements are missing.");
        return showMessage("Stock Alert form was not found.");
    }

    productInput.value = productName;
    productDisplay.value = productName;
    alertInput.value = "";

    openModal("productAlertForm");

    await loadProductUnits(productName, "productAlertUnit");

    if (globalUnit && [...unitSelect.options].some(
        option => option.value === globalUnit
    )) {
        unitSelect.value = globalUnit;
    }

    if (unitSelect.value) {
        await productAlertUnitChanged();
    }

    unitSelect.focus();
}

function closeProductAlert() {
    closeModal("productAlertForm");

    selectedAlertProduct = "";

    const unitSelect = document.getElementById("productAlertUnit");
    const alertInput = document.getElementById("productUnitAlert");

    if (unitSelect) unitSelect.value = "";
    if (alertInput) alertInput.value = "";
}

async function productAlertUnitChanged() {
    const productName =
        document.getElementById("productAlertProduct")?.value.trim();

    const unit =
        document.getElementById("productAlertUnit")?.value.trim();

    const alertInput =
        document.getElementById("productUnitAlert");

    if (!productName || !unit || !alertInput) return;

    alertInput.value = "";

    try {
        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "loadUnitCost",
                productName: productName,
                unit: unit
            }),
            cache: "no-store"
        });

        const result = await response.json();

        if (!response.ok) {
            console.error("LOAD STOCK ALERT ERROR:", result);
            return showMessage("Could not load this unit's alert.");
        }

        if (result.length) {
            alertInput.value =
                result[0].alert == null ? "" : result[0].alert;
        }
    } catch (error) {
        console.error("LOAD STOCK ALERT ERROR:", error);
        showMessage("Could not load this unit's alert.");
    }
}

async function saveProductUnitAlert() {
    const productName =
        document.getElementById("productAlertProduct")?.value.trim();

    const unit =
        document.getElementById("productAlertUnit")?.value.trim();

    const alertValue =
        document.getElementById("productUnitAlert")?.value.trim();

    if (!productName) {
        return showMessage("Product not selected.");
    }

    if (!unit || unit === "__ADD_NEW__") {
        return showMessage("Please select a unit.");
    }

    if (
        alertValue === "" ||
        !Number.isFinite(Number(alertValue)) ||
        Number(alertValue) < 0
    ) {
        return showMessage("Please enter a valid alert quantity.");
    }

    try {
        const check = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "checkProductUnit",
                productName: productName,
                unit: unit
            })
        });

        const existing = await check.json();

        if (!check.ok) {
            console.error("CHECK STOCK ALERT ERROR:", existing);
            return showMessage("Could not check the product unit.");
        }

        if (!existing.length) {
            return showMessage(
                "Please add the cost and the other details for this product."
            );
        }

        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "updateUnitAlert",
                id: existing[0].id,
                alert: Number(alertValue)
            })
        });

        const responseText = await response.text();

        if (!response.ok) {
            console.error("SAVE STOCK ALERT ERROR:", responseText);
            return showMessage("Could not save the stock alert.");
        }

        showMessage("Stock alert saved successfully.", true);

        closeProductAlert();

        await loadProducts();
    } catch (error) {
        console.error("SAVE STOCK ALERT ERROR:", error);
        showMessage("Something went wrong while saving the stock alert.");
    }
}

document.getElementById("productAlertForm")?.addEventListener(
    "keydown",
    function(e) {
        if (e.key === "Enter") {
            e.preventDefault();
            saveProductUnitAlert();
        }
    }
);
