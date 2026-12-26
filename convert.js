
// =====================================
// CONVERT MODULE
// =====================================

let conversions = [];

let editingConversion = null;

let conversionModalCreated = false;


// =====================================
// CREATE CONVERSION MODAL
// =====================================

function createConversionModal(){
    

    if(
        document.getElementById(
            "conversionModal"
        )
    ){
        return;
    }


    const modal =
        document.createElement("div");

    modal.id =
        "conversionModal";

    modal.style.cssText = `
        position:fixed;
        inset:0;
        background:rgba(0,0,0,.45);
        display:none;
        align-items:center;
        justify-content:center;
        z-index:9999;
        padding:20px;
    `;


    modal.innerHTML = `

        <div
            style="
                background:white;
                width:100%;
                max-width:700px;
                min-height:630px;
max-height:95vh;
overflow-y:auto;
                border-radius:14px;border-radius:14px !important;
overflow:hidden;
box-sizing:border-box;
                padding:30px;
                box-shadow:0 5px 25px rgba(0,0,0,.2);
            "
        >

            <div
                style="
                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                    margin-bottom:20px;
                "
            >

                <h2
                    id="conversionFormTitle"
                    style="margin:0"
                >
                    Add Conversion
                </h2>

                <button
                    type="button"
                    id="conversionCloseButton"
                    style="
                        background:#e5e7eb;
                        color:#111827;
                        border:none;
                        border-radius:7px;
                        padding:8px 14px;
                        cursor:pointer;
                        font-weight:bold;
                    "
                >
                    ✕
                </button>

            </div>


            <div
                style="
                    display:grid;
                    grid-template-columns:1fr 1fr;
                    gap:20px;
                "
            >

                <!-- FROM -->

                <div
                    style="
                        border:1px solid #ddd;
                        border-radius:10px;
                        padding:18px;
                    "
                >

                    <h3
                        style="
                            margin-top:0;
                            text-align:center;
                        "
                    >
                        FROM
                    </h3>


                    <label>Product</label>

                    <select
                        id="conversionFromProduct"
                        style="
                            width:100%;
                            padding:11px;
                            margin-top:6px;
                        "
                    >
                        <option value="">
                            Select Product
                        </option>
                    </select>


                    <label
                        style="
                            display:block;
                            margin-top:15px;
                        "
                    >
                        Unit
                    </label>

                    <select
                        id="conversionFromUnit"
                        style="
                            width:100%;
                            padding:11px;
                            margin-top:6px;
                        "
                    >
                        <option value="">
                            Select Unit
                        </option>
                    </select>


                    <label
                        style="
                            display:block;
                            margin-top:15px;
                        "
                    >
                        Quantity
                    </label>

                    <input
                        type="number"
                        id="conversionFromQuantity"
                        min="1"
                        step="1"
                        placeholder="Enter quantity"
                        style="
                            width:100%;
                            padding:11px;
                            margin-top:6px;
                        "
                    />


                    <div
                        id="conversionAvailableStock"
                        style="
                            margin-top:10px;
                            padding:10px;
                            background:#f3f4f6;
                            border-radius:7px;
                            font-size:14px;
                        "
                    >
                        Available Stock: 0
                    </div>

                </div>


                <!-- TO -->

                <div
                    style="
                        border:1px solid #ddd;
                        border-radius:10px;
                        padding:18px;
                    "
                >

                    <h3
                        style="
                            margin-top:0;
                            text-align:center;
                        "
                    >
                        TO
                    </h3>


                    <label>Product</label>

                    <input
                        id="conversionToProduct"
                        type="text"
                        readonly
                        style="
                            width:100%;
                            padding:11px;
                            margin-top:6px;
                            background:#f3f4f6;
                        "
                    />


                    <label
                        style="
                            display:block;
                            margin-top:15px;
                        "
                    >
                        Unit
                    </label>

                    <select
                        id="conversionToUnit"
                        style="
                            width:100%;
                            padding:11px;
                            margin-top:6px;
                        "
                    >
                        <option value="">
                            Select Unit
                        </option>
                    </select>


                    <label
                        style="
                            display:block;
                            margin-top:15px;
                        "
                    >
                        Quantity
                    </label>

                    <input
                        type="number"
                        id="conversionToQuantity"
                        min="1"
                        step="1"
                        placeholder="Enter quantity"
                        style="
                            width:100%;
                            padding:11px;
                            margin-top:6px;
                        "
                    />

                </div>

            </div>


            <label
                style="
                    display:block;
                    margin-top:20px;
                "
            >
                Conversion Date
            </label>

            <input
                type="date"
                id="conversionDate"
                style="
                    width:100%;
                    padding:11px;
                    margin-top:6px;
                "
            />


            <div
                id="conversionFormMessage"
                style="
                    display:none;
                    margin-top:15px;
                    padding:11px;
                    border-radius:7px;
                "
            ></div>


            <div
                style="
                    display:flex;
                    justify-content:flex-end;
                    gap:10px;
                    margin-top:20px;
                "
            >

                <button
                    type="button"
                    id="conversionCancelButton"
                    style="
                        background:#6b7280;
                        color:white;
                        border:none;
                        border-radius:7px;
                        padding:11px 18px;
                        cursor:pointer;
                        font-weight:bold;
                    "
                >
                    Cancel
                </button>


                <button
                    type="button"
                    id="conversionSaveButton"
                    style="
                        background:#2563eb;
                        color:white;
                        border:none;
                        border-radius:7px;
                        padding:11px 18px;
                        cursor:pointer;
                        font-weight:bold;
                    "
                >
                    Convert & Save
                </button>

            </div>

        </div>
    `;


    document.body.appendChild(modal);

    

    
modal.addEventListener("keydown", function(event) {

    if (event.key !== "Enter") return;

    // Don't trigger Save from a textarea
    if (event.target.tagName === "TEXTAREA") return;

    event.preventDefault();

    const saveButton = document.getElementById(
        "conversionSaveButton"
    );

    if (saveButton && !saveButton.disabled) {
        saveButton.click();
    }

});

    conversionModalCreated = true;


    document
        .getElementById(
            "conversionCloseButton"
        )
        .addEventListener(
            "click",
            closeConversionModal
        );


    document
        .getElementById(
            "conversionCancelButton"
        )
        .addEventListener(
            "click",
            closeConversionModal
        );


    document
        .getElementById(
            "conversionSaveButton"
        )
        .addEventListener(
            "click",
            saveConversion
        );


    document
        .getElementById(
            "conversionFromProduct"
        )
        .addEventListener(
            "change",
            async function(){

                const product =
                    this.value;

                document
                    .getElementById(
                        "conversionToProduct"
                    )
                    .value =
                    product;

                await updateConversionStock();

            }
        );


    document
        .getElementById(
            "conversionFromUnit"
        )
        .addEventListener(
            "change",
            updateConversionStock
        );

}


// =====================================
// OPEN ADD CONVERSION
// =====================================

async function toggleAddConversion(){

    createConversionModal();

    editingConversion = null;

    resetConversionForm();

    await loadConversionProducts();

    await loadConversionUnits();

    const modal =
        document.getElementById(
            "conversionModal"
        );

    modal.style.display =
        "flex";

}


// =====================================
// CLOSE MODAL
// =====================================

function closeConversionModal(){

    const modal =
        document.getElementById(
            "conversionModal"
        );

    if(modal){

        modal.style.display =
            "none";

    }

}

// CLOSE CONVERSION MODAL WHEN CLICKING OUTSIDE

document.addEventListener("click", function(e){

const modal = document.getElementById("conversionModal");

if(!modal || modal.style.display !== "flex") {
    return;
}

// Close only when the backdrop itself is clicked.
if(e.target === modal) {
    closeConversionModal();
}


});

 // CLOSE EDIT CART WHEN CLICKING OUTSIDE
document.addEventListener("click", function(e){

    const form = document.getElementById("editCartForm");

    if(!form || form.style.display !== "block") return;

    // Keep edit cart open when interacting with the message popup.
    if(
        e.target.closest("#messagePopup") ||
        e.target.closest("#messageOverlay")
    ){
        return;
    }

    // Keep the form open when clicking inside it.
    if(form.contains(e.target)) return;

    // Ignore the button that opens the edit form.
    const clickedButton = e.target.closest(
        '[onclick*="editCart"]'
    );

    if(clickedButton) return;

    closeModal("editCartForm");

});


// =====================================
// LOAD PRODUCTS
// =====================================

async function loadConversionProducts(){

    const select =
        document.getElementById(
            "conversionFromProduct"
        );

    if(!select){
        return;
    }


    try{

        const response =
    await fetch(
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


        const products =
            await response.json();


        if(!response.ok){

            console.error(
                "CONVERSION PRODUCTS ERROR:",
                products
            );

            return;

        }


        const oldValue =
            select.value;


        select.innerHTML =
            '<option value="">Select Product</option>';


        products.forEach(
            function(product){

                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    product.name;

                option.textContent =
                    product.name;

                select.appendChild(
                    option
                );

            }
        );


        if(oldValue){

            select.value =
                oldValue;

        }

    }catch(error){

        console.error(
            "CONVERSION PRODUCTS ERROR:",
            error
        );

    }

}


// =====================================
// LOAD GLOBAL UNITS
// =====================================

async function loadConversionUnits(){

    const fromSelect =
        document.getElementById(
            "conversionFromUnit"
        );

    const toSelect =
        document.getElementById(
            "conversionToUnit"
        );


    if(
        !fromSelect ||
        !toSelect
    ){
        return;
    }


    try{

        const response =
    await fetch(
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


        const rows =
            await response.json();


        if(!response.ok){

            console.error(
                "CONVERSION UNITS ERROR:",
                rows
            );

            return;

        }


        const units = [];

        const seen =
            new Set();


        rows.forEach(
            function(row){

                const unit =
                    (row.unit || "").trim();


                if(
                    unit &&
                    !seen.has(unit)
                ){

                    seen.add(unit);

                    units.push(unit);

                }

            }
        );


        setConversionUnits(
            fromSelect,
            units
        );

        setConversionUnits(
            toSelect,
            units
        );

    }catch(error){

        console.error(
            "CONVERSION UNITS ERROR:",
            error
        );

    }

}


// =====================================
// SET UNITS
// =====================================

function setConversionUnits(
    select,
    units
){

    const oldValue =
        select.value;


    select.innerHTML =
        '<option value="">Select Unit</option>';


    units.forEach(
        function(unit){

            const option =
                document.createElement(
                    "option"
                );

            option.value =
                unit;

            option.textContent =
                unit;

            select.appendChild(
                option
            );

        }
    );


    if(
        units.includes(oldValue)
    ){

        select.value =
            oldValue;

    }

}


// =====================================
// GET STOCK
// =====================================

async function getConversionStock(productName, unit){

    if(!productName || !unit){
        return 0;
    }

    async function postJSON(url, data){

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if(!response.ok || !Array.isArray(result)){
            throw new Error(
                "Stock API failed: " +
                url + " - " +
                JSON.stringify(result)
            );
        }

        return result;
    }

    const [allBuys, sales, conversionRows] =
        await Promise.all([

            postJSON("/api/buys", {
                action: "getAllBuyStock"
            }),

            postJSON("/api/sales", {
                action: "loadProductSales",
                product_name: productName,
                unit: unit
            }),

            postJSON("/api/sales", {
                action: "loadConversions",
                product_name: productName
            })

        ]);

    let stock = 0;

    // Add purchases for this product and unit.
    allBuys.forEach(function(row){

        if(
            row.product_name === productName &&
            row.unit === unit
        ){
            stock += Number(row.quantity) || 0;
        }

    });

    // Subtract sales for this product and unit.
    sales.forEach(function(row){
        stock -= Number(row.quantity) || 0;
    });

    // Apply previous conversions.
    conversionRows.forEach(function(row){

        if((row.from_unit || "").trim() === unit){
            stock -= Number(row.from_quantity) || 0;
        }

        if((row.to_unit || "").trim() === unit){
            stock += Number(row.to_quantity) || 0;
        }

    });

    return stock;
}



// =====================================
// UPDATE AVAILABLE STOCK
// =====================================

async function updateConversionStock(){

    const productSelect =
        document.getElementById(
            "conversionFromProduct"
        );

    const unitSelect =
        document.getElementById(
            "conversionFromUnit"
        );

    const display =
        document.getElementById(
            "conversionAvailableStock"
        );


    if(
        !productSelect ||
        !unitSelect ||
        !display
    ){

        return;

    }


    const product =
        productSelect.value;

    const unit =
        unitSelect.value;


    if(
        !product ||
        !unit
    ){

        display.textContent =
            "Available Stock: 0";

        return;

    }


    try{

        let stock =
            await getConversionStock(
                product,
                unit
            );


        // During edit, add the old
        // FROM quantity back temporarily.

        if(
            editingConversion &&
            editingConversion.product_name === product &&
            editingConversion.from_unit === unit
        ){

            stock +=
                Number(
                    editingConversion.from_quantity
                ) || 0;

        }


        display.textContent =
            "Available Stock: " +
            stock +
            " " +
            unit;

    }catch(error){

        display.textContent =
            "Available Stock: Unable to check";

    }

}


// =====================================
// NEXT CONVERSION NUMBER
// =====================================

async function getNextConversionNumber(){

    const response =
    await fetch(
        "/api/products",
        {
            method:"POST",
            headers:{
                "Content-Type":"application/json"
            },
            body:JSON.stringify({
                action:"loadConversions"
            })
        }
    );


    const allRows =
    await response.json();

const rows =
    allRows
        .sort(function(a,b){
            return Number(b.conversion_no) -
                   Number(a.conversion_no);
        })
        .slice(0,1);


    if(!response.ok){

        throw new Error(
            JSON.stringify(rows)
        );

    }


    if(
        !rows ||
        rows.length === 0
    ){

        return 1;

    }


    return (
        Number(
            rows[0].conversion_no
        ) || 0
    ) + 1;

}


// =====================================
// SHOW FORM MESSAGE
// =====================================


function showConversionMessage(text, type = "error") {
    showMessage(text, type === "success");
}


// =====================================
// CLEAR FORM MESSAGE
// =====================================

function clearConversionMessage(){

    const box =
        document.getElementById(
            "conversionFormMessage"
        );


    if(box){

        box.style.display =
            "none";

    }

}


async function getConversionSoldQuantity(productName, unit) {

    const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action: "loadProductSales",
            product_name: productName,
            unit: unit
        })
    });

    const result = await response.json();

    if (!response.ok || !Array.isArray(result)) {
        throw new Error("Could not check sold quantity.");
    }

    return result.reduce(function(total, row) {
        return total + (Number(row.quantity) || 0);
    }, 0);
}


// =====================================
// VALIDATE EDIT / DELETE STOCK
// =====================================

async function validateConversionStockChange(
    oldConversion,
    newConversion,
    actionWord
) {

    const conversion =
        newConversion || oldConversion;

    const productName = conversion.product_name;

    const units = new Set();

    if (oldConversion) {
        units.add(oldConversion.from_unit);
        units.add(oldConversion.to_unit);
    }

    if (newConversion) {
        units.add(newConversion.from_unit);
        units.add(newConversion.to_unit);
    }

    for (const unit of units) {

        if (!unit) continue;

        // Current stock includes the existing conversion.
        let resultingStock = await getConversionStock(
            productName,
            unit
        );

        // Reverse the old conversion.
        if (oldConversion) {

            if (oldConversion.from_unit === unit) {
                resultingStock +=
                    Number(oldConversion.from_quantity) || 0;
            }

            if (oldConversion.to_unit === unit) {
                resultingStock -=
                    Number(oldConversion.to_quantity) || 0;
            }
        }

        // Apply the proposed conversion.
        if (newConversion) {

            if (newConversion.from_unit === unit) {
                resultingStock -=
                    Number(newConversion.from_quantity) || 0;
            }

            if (newConversion.to_unit === unit) {
                resultingStock +=
                    Number(newConversion.to_quantity) || 0;
            }
        }

        // Reject only if this change creates negative stock.
        if (resultingStock < 0) {

            const soldQuantity =
                await getConversionSoldQuantity(
                    productName,
                    unit
                );

            showMessage(
                "Cannot " + actionWord +
                " this conversion below " +
                soldQuantity + " " + unit +
                " because they are already been sold.",
                false
            );

            return false;
        }
    }

    return true;
}


// =====================================
// SAVE CONVERSION
// =====================================

async function saveConversion(){

    clearConversionMessage();


    const product =
        document.getElementById(
            "conversionFromProduct"
        ).value;


    const fromUnit =
        document.getElementById(
            "conversionFromUnit"
        ).value;


    const toUnit =
        document.getElementById(
            "conversionToUnit"
        ).value;


    const fromQuantity =
        Number(
            document.getElementById(
                "conversionFromQuantity"
            ).value
        );


    const toQuantity =
        Number(
            document.getElementById(
                "conversionToQuantity"
            ).value
        );


    const conversionDate =
        document.getElementById(
            "conversionDate"
        ).value;


    // =================================
    // VALIDATION
    // =================================

    if(!product){

        showConversionMessage(
            "Please select a product.",
            "error"
        );

        return;

    }


    if(!fromUnit){

        showConversionMessage(
            "Please select the From Unit.",
            "error"
        );

        return;

    }


    if(!toUnit){

        showConversionMessage(
            "Please select the To Unit.",
            "error"
        );

        return;

    }


    if(fromUnit === toUnit){

        showConversionMessage(
            "From Unit and To Unit cannot be the same.",
            "error"
        );

        return;

    }


    if(
        !Number.isFinite(fromQuantity) ||
        fromQuantity <= 0
    ){

        showConversionMessage(
            "Enter a valid From quantity.",
            "error"
        );

        return;

    }


    if(
        !Number.isFinite(toQuantity) ||
        toQuantity <= 0
    ){

        showConversionMessage(
            "Enter a valid To quantity.",
            "error"
        );

        return;

    }


    if(!conversionDate){

        showConversionMessage(
            "Please select a conversion date.",
            "error"
        );

        return;

    }


    try{

        // =================================
        // CHECK AVAILABLE STOCK
        // =================================

        let available =
            await getConversionStock(
                product,
                fromUnit
            );


        // During edit, return the old
        // FROM quantity before validation.

        if(
            editingConversion &&
            editingConversion.product_name === product &&
            editingConversion.from_unit === fromUnit
        ){

            available +=
                Number(
                    editingConversion.from_quantity
                ) || 0;

        }


        if(
            fromQuantity >
            available
        ){

            showConversionMessage(
                "Not enough stock. Available: " +
                available +
                " " +
                fromUnit,
                "error"
            );

            return;

        }


        // =================================
        // CHECK RESULTING STOCK FOR BOTH UNITS
        // =================================

        const proposedConversion = {
            product_name: product,
            from_unit: fromUnit,
            from_quantity: fromQuantity,
            to_unit: toUnit,
            to_quantity: toQuantity
        };

        const stockChangeAllowed =
            await validateConversionStockChange(
                editingConversion || null,
                proposedConversion,
                "edit"
            );

        if (!stockChangeAllowed) {
            return;
        }


        // =================================
        // RATE
        // =================================
        //
        // Both quantities are entered
        // manually by the user.
        //
        // This value is ONLY stored because
        // conversion_rate is required by
        // the existing database schema.
        //
        // It is NEVER used to calculate
        // the To quantity.
        // =================================

        const storedRate =
            toQuantity /
            fromQuantity;


        // =================================
        // CONVERSION NUMBER
        // =================================

        let conversionNo;


        if(editingConversion){

            conversionNo =
                editingConversion.conversion_no;

        }else{

            conversionNo =
                await getNextConversionNumber();

        }


        // =================================
        // EDIT
        // =================================

        if(editingConversion){

            
const verified = await verifyAccountPassword(
    "conversion_edit",
    editingConversion.conversion_no,
    "edit",
    {
        product_name: editingConversion.product_name,        
        from_quantity: fromQuantity,
        to_quantity: toQuantity,
        from_unit: fromUnit,
        to_unit: toUnit
    }
);

            if(!verified){
                return;
            }
            const response =
    await fetch(
        "/api/products",
        {
            method:"POST",

            headers:{
                "Content-Type":
                    "application/json"
            },

            body:JSON.stringify({

                action:"updateConversion",

                conversion_no:
                    conversionNo,

                product_name:
                    product,

                from_unit:
                    fromUnit,

                from_quantity:
                    fromQuantity,

                to_unit:
                    toUnit,

                to_quantity:
                    toQuantity,

                conversion_rate:
                    Number(
                        storedRate.toFixed(4)
                    ),

                conversion_date:
                    conversionDate

            })
        }
    );


            if(!response.ok){

    const error =
        await response.text();

    console.error(
        "SUPABASE SAVE CONVERSION ERROR:",
        error
    );

    throw new Error(
        error
    );

}


            if(
                typeof showMessage ===
                "function"
            ){

                showMessage(
                    "Conversion updated successfully.",
                    "success"
                );

            }

        }else{

            // =================================
            // NEW CONVERSION
            // =================================

            const response =
    await fetch(
        "/api/products",
        {
            method:"POST",

            headers:{
                "Content-Type":
                    "application/json"
            },

            body:JSON.stringify({

                action:"addConversion",

                conversion_no:
                    conversionNo,

                product_name:
                    product,

                from_unit:
                    fromUnit,

                from_quantity:
                    fromQuantity,

                to_unit:
                    toUnit,

                to_quantity:
                    toQuantity,

                conversion_rate:
                    Number(
                        storedRate.toFixed(4)
                    ),

                conversion_date:
                    conversionDate

            })
        }
    );


            if(!response.ok){

                const error =
                    await response.text();

                throw new Error(
                    error
                );

            }


            if(
                typeof showMessage ===
                "function"
            ){

                showMessage(
                    "Conversion saved successfully.",
                    "success"
                );

            }

        }


        closeConversionModal();

        editingConversion = null;

        await loadConversions();


        // Refresh product stock immediately.

        if(
            typeof loadProducts ===
            "function"
        ){

            await loadProducts();

        }


        if(
            typeof loadCartProducts ===
            "function"
        ){

            await loadCartProducts();

        }

    }catch(error){

    console.error(
        "SAVE CONVERSION ERROR:",
        error
    );

    showConversionMessage(
        "Could not save conversion: " +
        (error.message || error),
        "error"
    );

}

}


// =====================================
// LOAD CONVERSIONS
// =====================================

async function loadConversions(){

    const tbody =
        document.getElementById(
            "conversionBody"
        );


    if(!tbody){

        return;

    }


    try{

        const response =
    await fetch(
        "/api/products",
        {
            method:"POST",

            headers:{
                "Content-Type":
                    "application/json"
            },

            body:JSON.stringify({
                action:"loadConversions"
            })
        }
    );


        conversions =
            await response.json();


        if(!response.ok){

            console.error(
                "CONVERSIONS LOAD ERROR:",
                conversions
            );

            tbody.innerHTML =
                `
                <tr>
                    <td
                        colspan="6"
                        style="text-align:center"
                    >
                        Could not load conversions.
                    </td>
                </tr>
                `;

            return;

        }


        renderConversions();
        createConversionSearch();

    }catch(error){

        console.error(
            "CONVERSIONS LOAD ERROR:",
            error
        );


        tbody.innerHTML =
            `
            <tr>
                <td
                    colspan="6"
                    style="text-align:center"
                >
                    Could not load conversions.
                </td>
            </tr>
            `;

    }

}


// =====================================
// RENDER CONVERSIONS
// =====================================

// =====================================
// RENDER CONVERSIONS
// =====================================

function renderConversions(){

    const tbody =
        document.getElementById(
            "conversionBody"
        );

    if(!tbody){
        return;
    }

    const searchInput =
        document.getElementById(
            "convertProductSearch"
        );

    const search =
        searchInput
            ? searchInput.value.trim().toLowerCase()
            : "";

    const filteredConversions =
        conversions.filter(function(row){

            const productName =
                String(
                    row.product_name || ""
                )
                .trim()
                .toLowerCase();

            return productName.includes(search);

        });


    tbody.innerHTML = "";


    if(!filteredConversions.length){

        tbody.innerHTML = `
            <tr>
                <td
                    colspan="6"
                    style="text-align:center"
                >
                    No conversions found.
                </td>
            </tr>
        `;

        return;

    }


    filteredConversions.forEach(
        function(row){

            const tr =
                document.createElement("tr");


            const date =
                row.conversion_date ||
                "-";


            const fromText =
                String(
                    row.from_quantity
                ) +
                " " +
                String(
                    row.from_unit
                );


            const toText =
                String(
                    row.to_quantity
                ) +
                " " +
                String(
                    row.to_unit
                );


            tr.innerHTML =

                "<td>" +
                    escapeConversionHtml(
                        row.conversion_no
                    ) +
                "</td>" +

                "<td>" +
                    escapeConversionHtml(
                        row.product_name
                    ) +
                "</td>" +

                "<td>" +
                    escapeConversionHtml(
                        fromText
                    ) +
                "</td>" +

                "<td>" +
                    escapeConversionHtml(
                        toText
                    ) +
                "</td>" +

                "<td>" +
                    escapeConversionHtml(
                        date
                    ) +
                "</td>" +

                "<td>" +

                    '<button ' +
                    'type="button" ' +
                    'style="' +
                    'background:#f59e0b;' +
                    'color:white;' +
                    'border:none;' +
                    'border-radius:6px;' +
                    'padding:7px 12px;' +
                    'margin-right:5px;' +
                    'cursor:pointer;' +
                    '" ' +
                    'onclick="editConversion(' +
                    Number(
                        row.conversion_no
                    ) +
                    ')">' +
                    'Edit' +
                    '</button>' +

                    '<button ' +
                    'type="button" ' +
                    'style="' +
                    'background:#dc2626;' +
                    'color:white;' +
                    'border:none;' +
                    'border-radius:6px;' +
                    'padding:7px 12px;' +
                    'cursor:pointer;' +
                    '" ' +
                    'onclick="deleteConversion(' +
                    Number(
                        row.conversion_no
                    ) +
                    ')">' +
                    'Delete' +
                    '</button>' +

                "</td>";


            tbody.appendChild(
                tr
            );

        }
    );

}

// =====================================
// FILTER CONVERSIONS BY PRODUCT
// =====================================

// =====================================
// FILTER CONVERSIONS BY PRODUCT
// =====================================

function filterConversions(){

    renderConversions();

}

// =====================================
// EDIT CONVERSION
// =====================================

// =====================================
// EDIT CONVERSION
// =====================================

async function editConversion(
    conversionNo
){

    const row =
        conversions.find(
            function(item){

                return Number(
                    item.conversion_no
                ) ===
                Number(
                    conversionNo
                );

            }
        );


    if(!row){

        return;

    }


    // =================================
    // PASSWORD VERIFICATION
    // =================================

    


    createConversionModal();

    editingConversion =
        row;


    await loadConversionProducts();

    await loadConversionUnits();


    const productSelect =
        document.getElementById(
            "conversionFromProduct"
        );


    const fromUnitSelect =
        document.getElementById(
            "conversionFromUnit"
        );


    const toUnitSelect =
        document.getElementById(
            "conversionToUnit"
        );


    const toProductInput =
        document.getElementById(
            "conversionToProduct"
        );


    const fromQuantityInput =
        document.getElementById(
            "conversionFromQuantity"
        );


    const toQuantityInput =
        document.getElementById(
            "conversionToQuantity"
        );


    const dateInput =
        document.getElementById(
            "conversionDate"
        );


    productSelect.value =
        row.product_name;


    toProductInput.value =
        row.product_name;


    fromUnitSelect.value =
        row.from_unit;


    toUnitSelect.value =
        row.to_unit;


    fromQuantityInput.value =
        row.from_quantity;


    toQuantityInput.value =
        row.to_quantity;


    dateInput.value =
        row.conversion_date ||
        getTodayConversionDate();


    document.getElementById(
        "conversionFormTitle"
    ).textContent =
        "Edit Conversion #" +
        row.conversion_no;


    document.getElementById(
        "conversionSaveButton"
    ).textContent =
        "Update Conversion";


    document.getElementById(
        "conversionModal"
    ).style.display =
        "flex";


    clearConversionMessage();

    await updateConversionStock();

}


// =====================================
// DELETE CONVERSION
// =====================================


async function deleteConversion(conversionNo) {

    const row = conversions.find(function(item) {
        return Number(item.conversion_no) ===
               Number(conversionNo);
    });

    if (!row) {
        return;
    }

    try {

        // Check stock before confirmation or password.
        const stockChangeAllowed =
            await validateConversionStockChange(
                row,
                null,
                "delete"
            );

        if (!stockChangeAllowed) {
            return;
        }

        const confirmed = confirm(
            "Delete Conversion #" + conversionNo + "?"
        );

        if (!confirmed) {
            return;
        }

        const verified = await verifyAccountPassword(
            "conversion_delete",
            conversionNo,
            "delete",
            {
                product_name: row.product_name,
                from_quantity: row.from_quantity,
                to_quantity: row.to_quantity,
                from_unit: row.from_unit,
                to_unit: row.to_unit
            }
        );

        if (!verified) {
            return;
        }

        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                action: "deleteConversion",
                conversion_no: conversionNo
            })
        });

        if (!response.ok) {
            const error = await response.text();

            console.error(
                "SUPABASE DELETE CONVERSION ERROR:",
                error
            );

            throw new Error(error);
        }

        showMessage("Conversion deleted.", "success");

        await loadConversions();

        if (typeof loadProducts === "function") {
            await loadProducts();
        }

        if (typeof loadCartProducts === "function") {
            await loadCartProducts();
        }

    } catch (error) {

        console.error("DELETE CONVERSION ERROR:", error);

        showMessage(
            "Could not delete conversion: " +
            (error.message || error),
            false
        );
    }
}



// =====================================
// RESET FORM
// =====================================

function resetConversionForm(){

    const product =
        document.getElementById(
            "conversionFromProduct"
        );

    const fromUnit =
        document.getElementById(
            "conversionFromUnit"
        );

    const toUnit =
        document.getElementById(
            "conversionToUnit"
        );

    const fromQuantity =
        document.getElementById(
            "conversionFromQuantity"
        );

    const toQuantity =
        document.getElementById(
            "conversionToQuantity"
        );

    const toProduct =
        document.getElementById(
            "conversionToProduct"
        );

    const date =
        document.getElementById(
            "conversionDate"
        );


    if(product){

        product.value = "";

    }


    if(fromUnit){

        fromUnit.value = "";

    }


    if(toUnit){

        toUnit.value = "";

    }


    if(fromQuantity){

        fromQuantity.value = "";

    }


    if(toQuantity){

        toQuantity.value = "";

    }


    if(toProduct){

        toProduct.value = "";

    }


    if(date){

        date.value =
            getTodayConversionDate();

    }


    const title =
        document.getElementById(
            "conversionFormTitle"
        );


    if(title){

        title.textContent =
            "Add Conversion";

    }


    const saveButton =
        document.getElementById(
            "conversionSaveButton"
        );


    if(saveButton){

        saveButton.textContent =
            "Convert & Save";

    }


    const stock =
        document.getElementById(
            "conversionAvailableStock"
        );


    if(stock){

        stock.textContent =
            "Available Stock: 0";

    }


    clearConversionMessage();

}


// =====================================
// TODAY DATE
// =====================================

function getTodayConversionDate(){

    const now =
        new Date();


    const year =
        now.getFullYear();


    const month =
        String(
            now.getMonth() + 1
        ).padStart(
            2,
            "0"
        );


    const day =
        String(
            now.getDate()
        ).padStart(
            2,
            "0"
        );


    return (
        year +
        "-" +
        month +
        "-" +
        day
    );

}


// =====================================
// ESCAPE HTML
// =====================================

function escapeConversionHtml(
    value
){

    return String(
        value ?? ""
    )
    .replace(
        /&/g,
        "&amp;"
    )
    .replace(
        /</g,
        "&lt;"
    )
    .replace(
        />/g,
        "&gt;"
    )
    .replace(
        /"/g,
        "&quot;"
    )
    .replace(
        /'/g,
        "&#039;"
    );

}

// =====================================
// CREATE CONVERSION SEARCH
// =====================================

// =====================================
// CREATE CONVERSION SEARCH
// =====================================

function createConversionSearch(){

    if(
        document.getElementById(
            "convertProductSearch"
        )
    ){
        return;
    }


    const tbody =
        document.getElementById(
            "conversionBody"
        );

    if(!tbody){
        return;
    }


    const table =
        tbody.closest("table");

    if(!table){
        return;
    }


    const searchContainer =
        document.createElement("div");

    searchContainer.style.cssText =
        "margin-bottom:15px;";


    searchContainer.innerHTML = `
        <input
            type="text"
            id="convertProductSearch"
            placeholder="Search product name..."
            style="
                width:100%;
                max-width:350px;
                padding:10px 12px;
                border:1px solid #ccc;
                border-radius:7px;
                font-size:14px;
            "
        />
    `;


    table.parentNode.insertBefore(
        searchContainer,
        table
    );


    document
        .getElementById(
            "convertProductSearch"
        )
        .addEventListener(
            "input",
            filterConversions
        );

}