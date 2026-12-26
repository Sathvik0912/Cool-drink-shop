let cartItems = [];
let nextCartId = 1;

// Set these when a customer card is opened.
let selectedCustomerPhone = "";
let selectedCustomerName = "";
let saleButton = null;
let cartViewMode = "customers";


/* =========================
   CART SUPABASE API
========================= */

async function cartApi(action, data = {}) {
    const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            action: action,
            ...data
        })
    });

    const responseText = await response.text();

    let result;

    try {
        result = responseText ? JSON.parse(responseText) : {};
    } catch {
        result = responseText;
    }

    if (!response.ok) {
        throw new Error(
            typeof result === "string"
                ? result
                : JSON.stringify(result)
        );
    }

    return result;
}

/* =========================
   LOAD SAVED CART FROM SUPABASE
========================= */



async function loadSavedCart() {
    if (!selectedCustomerPhone) {
        cartItems = [];
        nextCartId = 1;
        return;
    }

    try {
        const rows = await cartApi("loadCart", {
            phone_number: selectedCustomerPhone
        });

        if (!Array.isArray(rows)) {
            throw new Error(
                "Expected an array, received: " +
                JSON.stringify(rows)
            );
        }

        cartItems = rows.map(function (row) {
            return {
                id: Number(row.cart_id),
                product_name: row.product_name,
                unit: row.unit,
                quantity: Number(row.quantity),
                cost: Number(row.cost) || 0,
                manualCost: row.manual_cost === true,
                gst_percent:
                    row.gst_percent === null ||
                    row.gst_percent === undefined ||
                    row.gst_percent === ""
                        ? null
                        : Number(row.gst_percent),
                manualGST: row.manual_gst === true
            };
        });

        nextCartId = cartItems.reduce(function (maxId, item) {
            return Math.max(maxId, item.id);
        }, 0) + 1;

    } catch (error) {
        console.error("DETAILED CART LOAD ERROR:", error);
        throw error;
    }
}


/* =========================
   LOAD CART
========================= */


async function loadCart() {
    const body = document.getElementById("cartBody");
    const totalCostElement = document.getElementById("cartTotalCost");

    if (!body) return;

    // Keep this render tied to the customer and cart that started loading.
    const customerPhoneAtStart = selectedCustomerPhone;
    const itemsAtStart = cartItems;

    const isCurrentCart = function () {
        return (
            selectedCustomerPhone === customerPhoneAtStart &&
            cartItems === itemsAtStart
        );
    };

    if (!customerPhoneAtStart || cartViewMode !== "cart") {
        return;
    }

    /* REFRESH CURRENT COSTS */
    for (const item of itemsAtStart) {
        const productAtStart = item.product_name;
        const unitAtStart = item.unit;

        if (item.manualCost !== true) {
            const latestCost = await getProductCost(
                productAtStart,
                unitAtStart
            );

            // Stop if the customer/cart changed while awaiting the price.
            if (!isCurrentCart()) return;

            // Do not apply a result if this item has since changed.
            if (
                item.product_name !== productAtStart ||
                item.unit !== unitAtStart
            ) {
                continue;
            }

            item.priceUnavailable = latestCost === null;

            if (latestCost !== null) {
                item.cost = Number(latestCost);
            }
        } else {
            item.priceUnavailable = false;
        }
    }

    if (!isCurrentCart()) return;

    body.innerHTML = "";

    if (itemsAtStart.length === 0) {
        body.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center; padding:20px;">
                    No items in cart.
                </td>
            </tr>
        `;

        if (totalCostElement) {
            totalCostElement.textContent = "Total Cost: ₹0.00";
        }

        const existingSaleButton =
            document.getElementById("cartSaleButton");

        if (existingSaleButton) {
            existingSaleButton.style.display = "none";
        }

        return;
    }

    /* SALE BUTTON */
    if (!saleButton) {
        saleButton = document.createElement("button");
        saleButton.id = "cartSaleButton";
        saleButton.className = "add-button";
        saleButton.style.position = "fixed";
        saleButton.style.right = "30px";
        saleButton.style.bottom = "55px";
        saleButton.style.zIndex = "100";
        saleButton.textContent = "Sale";

        saleButton.onclick = function () {
            if (!selectedCustomerPhone || cartItems.length === 0) {
                showMessage("Cart is empty.");
                return;
            }

            if (cartItems.length === 1) {
                sellCartItem(cartItems[0].id);
                return;
            }

            showMessage("Please select the item to sell.");
        };

        const cartSection = document.getElementById("cartSection");

        if (cartSection) {
            cartSection.appendChild(saleButton);
        }
    }

    if (saleButton) {
        saleButton.style.display = "block";
    }

    let totalCartCost = 0;
    let hasUnavailablePrice = false;

    itemsAtStart.forEach(function (item) {
        const row = document.createElement("tr");

        /* PRODUCT */
        const productCell = document.createElement("td");
        productCell.textContent = item.product_name;

        /* UNIT */
        const unitCell = document.createElement("td");
        unitCell.textContent = item.unit;

        /* QUANTITY */
        const quantityCell = document.createElement("td");
        quantityCell.textContent = item.quantity;

        /* COST INCLUDING GST */
        const costCell = document.createElement("td");

        if (item.priceUnavailable) {
            costCell.textContent = "Unavailable";
            hasUnavailablePrice = true;
        } else {
            const baseAmount =
                (Number(item.cost) || 0) *
                (Number(item.quantity) || 0);

            const gstPercent =
                item.gst_percent === null ||
                item.gst_percent === undefined ||
                item.gst_percent === ""
                    ? 0
                    : Number(item.gst_percent);

            const validGST =
                Number.isFinite(gstPercent) &&
                gstPercent >= 0 &&
                gstPercent <= 100;

            const gstAmount = validGST
                ? baseAmount * gstPercent / 100
                : 0;

            const amountIncludingGST = baseAmount + gstAmount;

            totalCartCost += amountIncludingGST;

            costCell.textContent =
                "₹" + amountIncludingGST.toFixed(2);

            costCell.title =
                "Base: ₹" + baseAmount.toFixed(2) +
                " | GST (" + (validGST ? gstPercent : 0) +
                "%): ₹" + gstAmount.toFixed(2);
        }

        /* ACTIONS */
        const actionCell = document.createElement("td");
        actionCell.className = "table-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "✏️";
        editButton.title = "Edit Cart Item";

        editButton.onclick = function (event) {
            event.stopPropagation();

            if (selectedCustomerPhone !== customerPhoneAtStart) return;

            openEditCart(item);
        };

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "🗑️";
        deleteButton.title = "Delete Cart Item";

        deleteButton.onclick = function (event) {
            event.stopPropagation();

            if (selectedCustomerPhone !== customerPhoneAtStart) return;

            deleteCartItem(item.id);
        };

        actionCell.append(editButton, deleteButton);
        row.append(
            productCell,
            unitCell,
            quantityCell,
            costCell,
            actionCell
        );

        body.appendChild(row);
    });

    if (!isCurrentCart()) return;

    if (totalCostElement) {
        totalCostElement.textContent =
            "Total Cost: ₹" + totalCartCost.toFixed(2);

        if (hasUnavailablePrice) {
            totalCostElement.title =
                "Items with unavailable prices are excluded from this total.";
        } else {
            totalCostElement.title = "Includes GST.";
        }
    }
}


async function sellCartItem(id) {

    const item = cartItems.find(function (item) {
        return item.id === id;
    });

    
if (!item) {
    showMessage("Cart item no longer exists.");
    return;
}

if (item.priceUnavailable && !item.manualCost) {
    showMessage(
        "Price unavailable for " +
        item.product_name +
        " (" +
        item.unit +
        "). Please set a manual cost before selling."
    );
    return;
}

    /* =========================
       CONFIRMATION BOX
    ========================= */

    const overlay = document.createElement("div");
    overlay.id = "cartSaleConfirm";

    overlay.style.cssText = `
        position:fixed;
        top:50%;
        left:50%;
        transform:translate(-50%,-50%);
        background:white;
        padding:25px;
        border-radius:10px;
        box-shadow:0 5px 25px rgba(0,0,0,0.3);
        z-index:99999;
        text-align:center;
        min-width:300px;
    `;

    overlay.innerHTML = `
        <div style="font-size:18px;margin-bottom:18px;">
            Are you sure you want to sell this item?
        </div>

        <div style="margin-bottom:20px;line-height:1.8;">
            <b>${item.product_name}</b>
            <br>
            ${item.quantity} ${item.unit}
            <br>
            ₹${(
                (Number(item.cost) || 0) *
                (Number(item.quantity) || 0)
            ).toFixed(2)}
        </div>

        <div style="display:flex;justify-content:center;gap:12px;">
            <button id="confirmCartSale"
                style="background:#16a34a;color:white;border:none;padding:10px 24px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">
                Sale
            </button>

            <button id="cancelCartSale"
                style="background:#6b7280;color:white;border:none;padding:10px 24px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">
                Cancel
            </button>
        </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById("cancelCartSale").onclick = function () {
        overlay.remove();
    };

    /* =========================
       SALE
    ========================= */

    document.getElementById("confirmCartSale").onclick = async function () {

        overlay.remove();

        try {

            await loadSaleProducts();

            const product = document.getElementById("saleProduct");
            const unit = document.getElementById("saleUnit");
            const quantity = document.getElementById("saleQuantity");
            const cost = document.getElementById("saleCost");
            const soldTo = document.getElementById("soldTo");
            const soldDate = document.getElementById("soldDate");

            if (
                !product ||
                !unit ||
                !quantity ||
                !cost ||
                !soldTo
            ) {
                console.error("Cart sale form elements missing:", {
                    saleProduct: !!product,
                    saleUnit: !!unit,
                    saleQuantity: !!quantity,
                    saleCost: !!cost,
                    soldTo: !!soldTo
                });

                showMessage("Could not find the required Sales form fields.");
                return;
            }

            /* SELECT CART PRODUCT */

            product.value = item.product_name;
            product.dispatchEvent(new Event("change", { bubbles: true }));

            /* LOAD SALE UNITS */

            await loadSaleUnits(item.product_name, "saleUnit");

            unit.value = item.unit;
            unit.dispatchEvent(new Event("change", { bubbles: true }));

            /* QUANTITY */

            quantity.value = item.quantity;
            quantity.dispatchEvent(new Event("input", { bubbles: true }));
            quantity.dispatchEvent(new Event("change", { bubbles: true }));

            /* TOTAL COST */

            /* FINAL COST INCLUDING GST */

const baseAmount =
    (Number(item.cost) || 0) *
    (Number(item.quantity) || 0);

const gstPercent =
    item.gst_percent === null ||
    item.gst_percent === undefined ||
    item.gst_percent === ""
        ? 0
        : Number(item.gst_percent);

const finalAmount =
    baseAmount +
    (baseAmount * gstPercent / 100);

cost.value = finalAmount.toFixed(2);

cost.dispatchEvent(
    new Event("input", { bubbles: true })
);

cost.dispatchEvent(
    new Event("change", { bubbles: true })
);

            /* OTHER SALE DETAILS */

/* OTHER SALE DETAILS */

// Transfer the customer name saved with the cart item.
soldTo.value = selectedCustomerName;

            /* RECORD SALE */

            const saleSuccess = await addSale();

            if (!saleSuccess) {
                return;
            }

            /* DELETE CART ITEM ONLY AFTER SUCCESS */

            try {

                await cartApi("deleteCartItem", {
    cart_id: id,
    phone_number: selectedCustomerPhone
});

                await loadSavedCart();
                await loadCart();

            } catch (error) {

                console.error("REMOVE SOLD CART ITEM ERROR:", error);

                showMessage(
                    "Sale recorded, but the cart item could not be removed. Please remove it manually to avoid selling it again."
                );
            }

        } catch (error) {

            console.error("CART SALE ERROR:", error);
            showMessage("Unable to process the cart sale. Check the console for details.");

        }
    };
}



/* =========================
   LOAD PRODUCTS FOR CART
========================= */

async function loadCartProducts() {

    const selects = [

        document.getElementById("cartProduct"),

        document.getElementById("editCartProduct")

    ];

    try {

        const response =
    await fetch(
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

        const products =
            await response.json();

        if (!response.ok) {

            console.error(products);

            return;
        }


        selects.forEach(function (select) {

            if (!select) return;

            const oldValue =
                select.value;

            select.innerHTML =
                "<option value=''>Select Product</option>";

            products.forEach(function (product) {

                const option =
                    document.createElement("option");

                option.value =
                    product.name;

                option.textContent =
                    product.name;

                select.appendChild(option);

            });

            if (oldValue) {

                select.value =
                    oldValue;

            }

        });

    } catch (error) {

        console.error(
            "LOAD CART PRODUCTS ERROR:",
            error
        );

    }

}


/* =========================
   OPEN ADD CART
========================= */

/* =========================
   OPEN ADD CART
========================= */



async function toggleAddCart() {
    const product = document.getElementById("cartProduct");
    const unit = document.getElementById("cartUnit");
    const quantity = document.getElementById("cartQuantity");
    const cost = document.getElementById("cartCost");
    const manualCost = document.getElementById("manualCartCost");
    const gst = document.getElementById("cartGST");
    const manualGST = document.getElementById("manualCartGST");

    if (product) product.value = "";
    if (unit) unit.value = "";
    if (quantity) quantity.value = "";

    if (cost) {
        cost.value = "";
        cost.placeholder = "";
        cost.disabled = true;
    }

    if (manualCost) manualCost.checked = false;

    if (gst) {
        gst.value = "";
        gst.disabled = true;
    }

    if (manualGST) manualGST.checked = false;

    openModal("addCartForm");

    await loadCartProducts();
    await loadCartUnits("", "cartUnit");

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
        unit.value = "";
    }

    if (product) product.focus();
}




/* =========================
   CLOSE ADD CART
========================= */



function closeAddCart() {
    const product = document.getElementById("cartProduct");
    const unit = document.getElementById("cartUnit");
    const quantity = document.getElementById("cartQuantity");
    const cost = document.getElementById("cartCost");
    const manualCost = document.getElementById("manualCartCost");
    const gst = document.getElementById("cartGST");
    const manualGST = document.getElementById("manualCartGST");

    if (product) product.value = "";
    if (unit) unit.value = "";
    if (quantity) quantity.value = "";

    if (cost) {
        cost.value = "";
        cost.placeholder = "";
        cost.disabled = true;
    }

    if (manualCost) manualCost.checked = false;

    if (gst) {
        gst.value = "";
        gst.disabled = true;
    }

    if (manualGST) manualGST.checked = false;

    closeModal("addCartForm");
}





function toggleManualCartGST() {
    const checkbox = document.getElementById("manualCartGST");
    const gstInput = document.getElementById("cartGST");

    if (!checkbox || !gstInput) return;

    gstInput.disabled = !checkbox.checked;

    if (checkbox.checked) {
        gstInput.focus();
    } else {
        cartProductChanged();
    }
}

function toggleEditManualCartGST() {
    const checkbox = document.getElementById("editManualCartGST");
    const gstInput = document.getElementById("editCartGST");

    if (!checkbox || !gstInput) return;

    gstInput.disabled = !checkbox.checked;

    if (checkbox.checked) {
        gstInput.focus();
    } else {
        editCartProductChanged();
    }
}









async function cartProductChanged() {
    const productInput = document.getElementById("cartProduct");
    const unitInput = document.getElementById("cartUnit");
    const quantityInput = document.getElementById("cartQuantity");
    const costInput = document.getElementById("cartCost");
    const costCheckbox = document.getElementById("manualCartCost");
    const gstInput = document.getElementById("cartGST");
    const gstCheckbox = document.getElementById("manualCartGST");

    if (!productInput || !unitInput) return;

    const product = productInput.value;
    const unit = unitInput.value;

    if (!product || !unit) {
        if (!(costCheckbox && costCheckbox.checked) && costInput) {
            costInput.value = "";
            costInput.placeholder = "";
        }

        if (!(gstCheckbox && gstCheckbox.checked) && gstInput) {
            gstInput.value = "";
        }

        return;
    }

    try {
        if (!(costCheckbox && costCheckbox.checked) && costInput) {
            const cost = await getProductCost(product, unit);

            // Ignore results if the selection changed while loading.
            if (
                productInput.value !== product ||
                unitInput.value !== unit
            ) return;

            if (cost === null) {
                costInput.value = "";
                costInput.placeholder = "Unavailable";
            } else {
                costInput.placeholder = "";

                const quantity = Number(quantityInput?.value) || 0;
                costInput.value = (Number(cost) * quantity).toFixed(2);
            }
        }

        if (!(gstCheckbox && gstCheckbox.checked) && gstInput) {
            const gstPercent = await getProductGST(product, unit);

            // Ignore results if the selection changed while loading.
            if (
                productInput.value !== product ||
                unitInput.value !== unit
            ) return;

            if (
                gstPercent !== null &&
                (
                    !Number.isFinite(Number(gstPercent)) ||
                    Number(gstPercent) < 0 ||
                    Number(gstPercent) > 100
                )
            ) {
                gstInput.value = "";
                showMessage("The product GST percentage is invalid.");
            } else {
                gstInput.value =
                    gstPercent === null ? "" : String(Number(gstPercent));
            }

            gstInput.disabled = true;
        }
    } catch (error) {
        console.error("CART PRODUCT CHANGE ERROR:", error);

        if (!(costCheckbox && costCheckbox.checked) && costInput) {
            costInput.value = "";
            costInput.placeholder = "Unavailable";
        }

        if (!(gstCheckbox && gstCheckbox.checked) && gstInput) {
            gstInput.value = "";
        }
    }
}







function cartQuantityChanged() {
    const product = document.getElementById("cartProduct").value;
    const unit = document.getElementById("cartUnit").value;
    const checkbox = document.getElementById("manualCartCost");

    if (!product || !unit) return;
    if (checkbox && checkbox.checked) return;

    cartProductChanged();
}


function toggleEditManualCartCost() {
    const checkbox = document.getElementById("editManualCartCost");
    const costInput = document.getElementById("editCartCost");
    const productInput = document.getElementById("editCartProduct");
    const unitInput = document.getElementById("editCartUnit");
    const quantityInput = document.getElementById("editCartQuantity");

    if (
        !checkbox ||
        !costInput ||
        !productInput ||
        !unitInput ||
        !quantityInput
    ) {
        return;
    }

    if (checkbox.checked) {
        costInput.disabled = false;
        costInput.focus();
        return;
    }

    costInput.disabled = true;

    const product = productInput.value;
    const unit = unitInput.value;
    const quantity = Number(quantityInput.value) || 0;

    if (!product || !unit || quantity <= 0) {
        costInput.value = "";
        return;
    }

    // Capture selections so an older request cannot overwrite newer edits.
    getProductCost(product, unit)
        .then(function (cost) {
            if (
                checkbox.checked ||
                productInput.value !== product ||
                unitInput.value !== unit ||
                (Number(quantityInput.value) || 0) !== quantity
            ) {
                return;
            }

            costInput.value =
                cost === null
                    ? ""
                    : (Number(cost) * quantity).toFixed(2);
        })
        .catch(function (error) {
            console.error("EDIT CART COST ERROR:", error);
            costInput.value = "";
            showMessage("Could not load the product cost.");
        });
}


/* =========================
   LOAD CART UNITS
   GLOBAL UNITS
========================= */

async function loadCartUnits(
    productName,
    selectId
) {

    const select =
        document.getElementById(selectId);

    if (!select) return;

    try {

        const oldUnit =
            select.value;


        /*
         * UNITS ARE GLOBAL.
         *
         * Example:
         * If Box was added for Coca Cola,
         * Box will also appear for Pepsi,
         * Sprite, etc.
         *
         * Cost remains product + unit specific.
         */

        const response =
    await fetch(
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


        const data =
            await response.json();


        if (!response.ok) {

            console.error(
                "LOAD CART UNITS ERROR:",
                data
            );

            return;

        }


        const units = [];


        /* BUILD UNIQUE GLOBAL UNIT LIST */

        data.forEach(function (row) {

            const unit =
                (row.unit || "").trim();

            if (
                unit &&
                !units.includes(unit)
            ) {

                units.push(unit);

            }

        });


                /*
         * GLOBAL LEAD UNIT
         *
         * The first unit by id is the global Lead Unit.
         */

        let leadUnit = globalUnit;

        


        /* CLEAR DROPDOWN */

        select.innerHTML = "";


        const defaultOption =
            document.createElement("option");

        defaultOption.value = "";

        defaultOption.textContent =
            "Select Unit";

        select.appendChild(
            defaultOption
        );


        /* ADD ALL GLOBAL UNITS */

        units.forEach(function (unit) {

            const option =
                document.createElement("option");

            option.value =
                unit;

            option.textContent =
                unit;

            select.appendChild(
                option
            );

        });


                /* RESTORE PREVIOUS UNIT */

       
/* RESTORE THE EXISTING UNIT FIRST.
   Use the global lead unit only when no previous unit is available. */

if (oldUnit && units.includes(oldUnit)) {
    select.value = oldUnit;
} else if (leadUnit && units.includes(leadUnit)) {
    select.value = leadUnit;
} else {
    select.value = "";
}


    } catch (error) {

        console.error(
            "LOAD CART UNITS ERROR:",
            error
        );

    }

}


/* =========================
   CHECK AVAILABLE STOCK
========================= */

async function getAvailableStock(
    productName,
    unit
) {

    try {

        /* TOTAL BOUGHT */

        const buysResponse =
    await fetch(
        "/api/sales",
        {
            method:"POST",
            headers:{
                "Content-Type":"application/json"
            },
            body:JSON.stringify({
                action:"loadBuyStock",
                product_name:productName,
                unit:unit
            })
        }
    );

        const buys =
            await buysResponse.json();

        if (!buysResponse.ok) {

            console.error(buys);

            return null;
        }


        /* TOTAL SOLD */

        const salesResponse =
    await fetch(
        "/api/sales",
        {
            method:"POST",
            headers:{
                "Content-Type":"application/json"
            },
            body:JSON.stringify({
                action:"loadProductSales",
                product_name:productName,
                unit:unit
            })
        }
    );

        const sales =
            await salesResponse.json();

        if (!salesResponse.ok) {

            console.error(sales);

            return null;
        }


        /* CONVERSIONS */

        const conversionsResponse =
    await fetch(
        "/api/sales",
        {
            method:"POST",
            headers:{
                "Content-Type":"application/json"
            },
            body:JSON.stringify({
                action:"loadConversions",
                product_name:productName
            })
        }
    );

        const conversions =
            await conversionsResponse.json();

        if (!conversionsResponse.ok) {

            console.error(conversions);

            return null;
        }


        let stock = 0;


        /* BUY + */

        buys.forEach(function (buy) {

            stock +=
                Number(buy.quantity) || 0;

        });


        /* SALE - */

        sales.forEach(function (sale) {

            stock -=
                Number(sale.quantity) || 0;

        });


        /* CONVERSION */

        conversions.forEach(function (conversion) {

            const fromUnit =
                (conversion.from_unit || "").trim();

            const toUnit =
                (conversion.to_unit || "").trim();


            /* FROM UNIT - */

            if (fromUnit === unit) {

                stock -=
                    Number(
                        conversion.from_quantity
                    ) || 0;

            }


            /* TO UNIT + */

            if (toUnit === unit) {

                stock +=
                    Number(
                        conversion.to_quantity
                    ) || 0;

            }

        });


        return stock;


    } catch (error) {

        console.error(
            "STOCK CHECK ERROR:",
            error
        );

        return null;

    }

}


/* =========================
   GET PRODUCT + UNIT COST
========================= */


async function getProductCost(productName, unit) {
    try {
        const result = await cartApi("getUnitCost", {
            product_name: productName,
            unit: unit
        });

        if (!result || !result.length) {
            return null;
        }

        const cost = result[0].cost;

        if (
            cost === null ||
            cost === undefined ||
            cost === ""
        ) {
            return null;
        }

        const numericCost = Number(cost);

        return Number.isFinite(numericCost) && numericCost >= 0
            ? numericCost
            : null;

    } catch (error) {
        console.error("GET PRODUCT COST ERROR:", error);
        throw error;
    }
}


async function getProductGST(productName, unit) {
    try {
        const result = await cartApi("getUnitGST", {
            product_name: productName,
            unit: unit
        });

        if (!result || !result.length) {
            return null;
        }

        const gst = result[0].gst_percent;

        if (gst === null || gst === undefined || gst === "") {
            return null;
        }

        const gstPercent = Number(gst);

        return Number.isFinite(gstPercent)
            ? gstPercent
            : null;

    } catch (error) {
        console.error("GET PRODUCT GST ERROR:", error);
        throw error;
    }
}



/* =========================
   ADD CART ITEM
========================= */


async function addCartItem() {
    const productName =
        document.getElementById("cartProduct").value;

    const unit =
        document.getElementById("cartUnit").value;

    const quantity =
        Number(document.getElementById("cartQuantity").value);

    const manualCost =
        document.getElementById("manualCartCost").checked;

    const costValue =
        document.getElementById("cartCost").value.trim();

    const enteredCost =
        costValue === "" ? NaN : Number(costValue);

    // GST fields
    const manualGST =
        document.getElementById("manualCartGST").checked;

    const gstValue =
        document.getElementById("cartGST").value.trim();

    const enteredGST =
        gstValue === "" ? NaN : Number(gstValue);

    if (!selectedCustomerPhone) {
        showMessage("Please select a customer first.");
        return;
    }

    if (!productName || !unit || quantity <= 0) {
        showMessage("Please fill all cart details correctly.");
        return;
    }

    try {
        const availableStock = await getAvailableStock(
            productName,
            unit
        );

        if (availableStock === null) {
            showMessage("Could not check stock.");
            return;
        }

        if (availableStock <= 0) {
            showMessage("Cannot add to cart. No stock available.");
            return;
        }

        const existingItem = cartItems.find(function (item) {
            return (
                item.product_name === productName &&
                item.unit === unit
            );
        });

        const existingQuantity = existingItem
            ? Number(existingItem.quantity)
            : 0;

        if (existingQuantity + quantity > availableStock) {
            showMessage(
                "Cannot add to cart. Only " +
                availableStock + " " + unit +
                "(s) available."
            );
            return;
        }

        // Determine cost
        let cost;

        if (manualCost) {
            if (
                !Number.isFinite(enteredCost) ||
                enteredCost < 0
            ) {
                showMessage("Please enter a valid cost.");
                return;
            }

            cost = enteredCost / quantity;
        } else {
            cost = await getProductCost(productName, unit);

            if (cost === null) {
                showMessage("Please add cost.");
                return;
            }
        }

        // Determine GST
        let gstPercent;

        if (manualGST) {
            if (
                !Number.isFinite(enteredGST) ||
                enteredGST < 0 ||
                enteredGST > 100
            ) {
                showMessage(
                    "Please enter a valid GST percentage between 0 and 100."
                );
                return;
            }

            gstPercent = enteredGST;
        } else {
            gstPercent = await getProductGST(productName, unit);

            if (
                gstPercent !== null &&
                (
                    !Number.isFinite(Number(gstPercent)) ||
                    Number(gstPercent) < 0 ||
                    Number(gstPercent) > 100
                )
            ) {
                showMessage("The product GST percentage is invalid.");
                return;
            }

            gstPercent =
                gstPercent === null
                    ? null
                    : Number(gstPercent);
        }

        // Save or update cart item
        if (existingItem) {
            await cartApi("updateCartItem", {
                cart_id: existingItem.id,
                phone_number: selectedCustomerPhone,
                product_name: productName,
                unit: unit,
                quantity: existingQuantity + quantity,
                cost: cost,
                manual_cost: manualCost,
                gst_percent: gstPercent,
                manual_gst: manualGST
            });
        } else {
            await cartApi("addCartItem", {
                phone_number: selectedCustomerPhone,
                product_name: productName,
                unit: unit,
                quantity: quantity,
                cost: cost,
                manual_cost: manualCost,
                gst_percent: gstPercent,
                manual_gst: manualGST
            });
        }

        await loadSavedCart();
        closeAddCart();

        showMessage("Item added to cart successfully.", true);

        await loadCart();

    } catch (error) {
        console.error("ADD CART ERROR:", error);
        showMessage(
            "Something went wrong while adding cart item."
        );
    }
}



async function editCartProductChanged() {
    const productInput = document.getElementById("editCartProduct");
    const unitInput = document.getElementById("editCartUnit");
    const quantityInput = document.getElementById("editCartQuantity");
    const costInput = document.getElementById("editCartCost");
    const costCheckbox = document.getElementById("editManualCartCost");
    const gstInput = document.getElementById("editCartGST");
    const gstCheckbox = document.getElementById("editManualCartGST");

    if (
        !productInput ||
        !unitInput ||
        !quantityInput
    ) {
        return;
    }

    const product = productInput.value;
    const unit = unitInput.value;
    const quantity = Number(quantityInput.value);

    if (!product || !unit || !Number.isFinite(quantity) || quantity <= 0) {
        if (!(costCheckbox && costCheckbox.checked) && costInput) {
            costInput.value = "";
        }

        if (!(gstCheckbox && gstCheckbox.checked) && gstInput) {
            gstInput.value = "";
        }

        return;
    }

    try {
        /* =========================
           UPDATE COST IMMEDIATELY
        ========================= */

        if (!(costCheckbox && costCheckbox.checked) && costInput) {
            const cost = await getProductCost(product, unit);

            // Ignore an outdated response if the fields changed.
            if (
                productInput.value !== product ||
                unitInput.value !== unit ||
                Number(quantityInput.value) !== quantity ||
                (costCheckbox && costCheckbox.checked)
            ) {
                return;
            }

            costInput.value =
                cost === null
                    ? ""
                    : (Number(cost) * quantity).toFixed(2);

            costInput.disabled = true;
        }

        /* =========================
           UPDATE GST PERCENTAGE
        ========================= */

        if (!(gstCheckbox && gstCheckbox.checked) && gstInput) {
            const gstPercent = await getProductGST(product, unit);

            // Ignore an outdated response if the fields changed.
            if (
                productInput.value !== product ||
                unitInput.value !== unit ||
                Number(quantityInput.value) !== quantity ||
                (gstCheckbox && gstCheckbox.checked)
            ) {
                return;
            }

            if (
                gstPercent !== null &&
                (
                    !Number.isFinite(Number(gstPercent)) ||
                    Number(gstPercent) < 0 ||
                    Number(gstPercent) > 100
                )
            ) {
                gstInput.value = "";
                showMessage("The product GST percentage is invalid.");
            } else {
                gstInput.value =
                    gstPercent === null
                        ? ""
                        : String(Number(gstPercent));
            }

            gstInput.disabled = true;
        }
    } catch (error) {
        console.error("EDIT CART PRODUCT CHANGE ERROR:", error);
        showMessage("Could not load the product cost or GST.");
    }
}





function editCartQuantityChanged() {
    const productInput = document.getElementById("editCartProduct");
    const unitInput = document.getElementById("editCartUnit");
    const quantityInput = document.getElementById("editCartQuantity");
    const costInput = document.getElementById("editCartCost");
    const manualCostCheckbox = document.getElementById("editManualCartCost");
    const idInput = document.getElementById("editCartId");

    if (
        !productInput ||
        !unitInput ||
        !quantityInput ||
        !costInput
    ) {
        return;
    }

    // Do not change a manually entered total cost.
    if (manualCostCheckbox && manualCostCheckbox.checked) {
        return;
    }

    const product = productInput.value;
    const unit = unitInput.value;
    const quantity = Number(quantityInput.value);

    if (
        !product ||
        !unit ||
        !Number.isFinite(quantity) ||
        quantity <= 0
    ) {
        costInput.value = "";
        return;
    }

    // Calculate instantly using the current cart item's unit cost.
    const cartId = Number(idInput?.value);

    const currentItem = cartItems.find(function (item) {
        return item.id === cartId;
    });

    if (
        currentItem &&
        currentItem.product_name === product &&
        currentItem.unit === unit &&
        currentItem.manualCost !== true &&
        !currentItem.priceUnavailable
    ) {
        costInput.value = (
            Number(currentItem.cost) * quantity
        ).toFixed(2);

        costInput.disabled = true;
    }

    // Refresh the price and GST through the existing logic.
    // Its checks prevent outdated requests from overwriting newer edits.
    editCartProductChanged();
}



/* =========================
   OPEN EDIT CART
========================= */


async function openEditCart(item) {
    await loadCartProducts();

    document.getElementById("editCartId").value = item.id;

    const productSelect = document.getElementById("editCartProduct");
    const unitSelect = document.getElementById("editCartUnit");

    productSelect.value = item.product_name;

    await loadCartUnits(item.product_name, "editCartUnit");

    unitSelect.value = item.unit;

    if (unitSelect.value !== item.unit) {
        const option = document.createElement("option");
        option.value = item.unit;
        option.textContent = item.unit;
        unitSelect.appendChild(option);
        unitSelect.value = item.unit;
    }

    document.getElementById("editCartQuantity").value = item.quantity;

    const manualCost = document.getElementById("editManualCartCost");
    const costInput = document.getElementById("editCartCost");

    if (manualCost) {
        manualCost.checked = item.manualCost === true;
    }

    if (costInput) {
        costInput.disabled = item.manualCost !== true;
        costInput.value = item.priceUnavailable
            ? ""
            : (
                (Number(item.cost) || 0) *
                (Number(item.quantity) || 0)
            ).toFixed(2);
    }

    const manualGST = document.getElementById("editManualCartGST");
    const gstInput = document.getElementById("editCartGST");

    if (manualGST) {
        manualGST.checked = item.manualGST === true;
    }

    if (gstInput) {
        gstInput.value =
            item.gst_percent === null ||
            item.gst_percent === undefined ||
            !Number.isFinite(Number(item.gst_percent))
                ? ""
                : Number(item.gst_percent);

        gstInput.disabled = item.manualGST !== true;
    }

    openModal("editCartForm");
    productSelect.focus();
}



/* =========================
   CANCEL EDIT
========================= */

function cancelEditCart() {

    closeModal("editCartForm");

}


/* =========================
   UPDATE CART ITEM
========================= */


async function updateCartItem() {
    const id = Number(
        document.getElementById("editCartId").value
    );

    const productName =
        document.getElementById("editCartProduct").value;

    const unit =
        document.getElementById("editCartUnit").value;

    const quantity = Number(
        document.getElementById("editCartQuantity").value
    );

    const manualCost =
        document.getElementById("editManualCartCost").checked;

    const costValue =
        document.getElementById("editCartCost").value.trim();

    const enteredCost =
        costValue === "" ? NaN : Number(costValue);

    const manualGST =
        document.getElementById("editManualCartGST").checked;

    const gstValue =
        document.getElementById("editCartGST").value.trim();

    const enteredGST =
        gstValue === "" ? NaN : Number(gstValue);

    if (!selectedCustomerPhone) {
        showMessage("Please select a customer first.");
        return;
    }

    if (!id || !productName || !unit || !Number.isFinite(quantity) || quantity <= 0) {
        showMessage("Please fill all cart details correctly.");
        return;
    }

    try {
        const currentItem = cartItems.find(function (item) {
            return item.id === id;
        });

        if (!currentItem) {
            showMessage("Cart item no longer exists.");
            return;
        }

        const availableStock = await getAvailableStock(productName, unit);

        if (availableStock === null) {
            showMessage("Could not check stock.");
            return;
        }

        // Return the current item's quantity when validating the same product/unit.
        const sameProductAndUnit =
            currentItem.product_name === productName &&
            currentItem.unit === unit;

        const allowedStock = availableStock +
            (sameProductAndUnit ? Number(currentItem.quantity) || 0 : 0);

        if (quantity > allowedStock) {
            showMessage(
                "Cannot update cart. Only " +
                allowedStock + " " + unit +
                "(s) available."
            );
            return;
        }

        let cost;

        if (manualCost) {
            if (!Number.isFinite(enteredCost) || enteredCost < 0) {
                showMessage("Please enter a valid cost.");
                return;
            }

            cost = enteredCost / quantity;
        } else {
            cost = await getProductCost(productName, unit);

            if (cost === null) {
                showMessage(
                    "Price unavailable for " +
                    productName + " (" + unit + ")."
                );
                return;
            }
        }

        let gstPercent;

        if (manualGST) {
            if (
                !Number.isFinite(enteredGST) ||
                enteredGST < 0 ||
                enteredGST > 100
            ) {
                showMessage(
                    "Please enter a valid GST percentage between 0 and 100."
                );
                return;
            }

            gstPercent = enteredGST;
        } else {
            gstPercent = await getProductGST(productName, unit);

            if (
                gstPercent !== null &&
                (
                    !Number.isFinite(Number(gstPercent)) ||
                    Number(gstPercent) < 0 ||
                    Number(gstPercent) > 100
                )
            ) {
                showMessage("The product GST percentage is invalid.");
                return;
            }

            gstPercent =
                gstPercent === null ? null : Number(gstPercent);
        }

        await cartApi("updateCartItem", {
            cart_id: id,
            phone_number: selectedCustomerPhone,
            product_name: productName,
            unit: unit,
            quantity: quantity,
            cost: cost,
            manual_cost: manualCost,
            gst_percent: gstPercent,
            manual_gst: manualGST
        });

        await loadSavedCart();
        cancelEditCart();

        showMessage("Cart item updated successfully.", true);

        await loadCart();

    } catch (error) {
        console.error("UPDATE CART ERROR:", error);
        showMessage(
            "Something went wrong while updating cart item."
        );
    }
}



async function deleteCartItem(id) {
    if (!selectedCustomerPhone) {
        showMessage("Please select a customer first.");
        return;
    }

    if (!confirm("Delete this cart item?")) return;

    try {
        await cartApi("deleteCartItem", {
            cart_id: id,
            phone_number: selectedCustomerPhone
        });

        await loadSavedCart();
        await loadCart();

        showMessage("Cart item deleted successfully.", true);

    } catch (error) {
        console.error("DELETE CART ERROR:", error);
        showMessage("Could not delete cart item.");
    }
}


async function clearCart() {
    if (!selectedCustomerPhone) {
        showMessage("Please select a customer first.");
        return;
    }

    if (cartItems.length === 0) {
        showMessage("Cart is already empty.");
        return;
    }

    if (!confirm("Are you sure you want to clear the entire cart?")) {
        return;
    }

    try {
        await cartApi("clearCart", {
            phone_number: selectedCustomerPhone
        });

        await loadSavedCart();
        await loadCart();

        showMessage("Cart cleared successfully.", true);

    } catch (error) {
        console.error("CLEAR CART ERROR:", error);
        showMessage("Could not clear cart.");
    }
}

/* LOAD SAVED CART WHEN PAGE OPENS */

async function initializeSavedCart() {
    // A customer must be selected before loading their cart.
    if (!selectedCustomerPhone) {
        return;
    }

    try {
        await loadSavedCart();
        await loadCart();
    } catch (error) {
        console.error("LOAD SAVED CART ERROR:", error);
        showMessage("Could not load saved cart.");
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeSavedCart,
        { once: true }
    );
} else {
    initializeSavedCart();
}


/* =========================
   CUSTOMER SELECTION PAGE
========================= */

function openAddCustomerCart() {
    const name = document.getElementById("customerCartName");
    const phone = document.getElementById("customerCartPhone");
    const address = document.getElementById("customerCartAddress");
    const gst = document.getElementById("customerCartGST");

    if (name) name.value = "";
    if (phone) phone.value = "";
    if (address) address.value = "";
    if (gst) gst.value = "";

    openModal("addCustomerCartForm");

    if (name) name.focus();
}

function closeAddCustomerCart() {
    closeModal("addCustomerCartForm");
}




async function loadCustomerCarts() {
    const container = document.getElementById("customerCards");
    if (!container) return;

    container.replaceChildren();

    const loading = document.createElement("p");
    loading.textContent = "Loading customers...";
    container.appendChild(loading);

    try {
        const customers = await cartApi("loadCustomerCarts");

        if (!Array.isArray(customers)) {
            throw new Error(
                "Expected customer array: " + JSON.stringify(customers)
            );
        }

        container.replaceChildren();

        if (customers.length === 0) {
            const empty = document.createElement("p");
            empty.textContent =
                "No customers yet. Click Add a Customer to begin.";
            container.appendChild(empty);
            return;
        }

        customers.forEach(function (customer) {
            const card = document.createElement("div");

            card.className = "product-card customer-card";
            card.tabIndex = 0;
            card.setAttribute(
                "aria-label",
                "Open cart for " + (customer.person_name || "customer")
            );

            // Customer details
            const heading = document.createElement("h3");
            heading.textContent =
                customer.person_name || "Unnamed Customer";

            const phone = document.createElement("p");
            phone.textContent =
                "Phone: " + (customer.phone || "N/A");

            const address = document.createElement("p");
            address.textContent =
                "Address: " + (customer.address || "N/A");

            const gst = document.createElement("p");
            gst.textContent =
                "GST: " + (customer.gstin || "Not provided");

            // Action buttons — use the same classes as Product cards
            const actions = document.createElement("div");
            actions.className = "product-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "edit-btn";
            editButton.textContent = "✏️";
            editButton.title = "Edit Customer";
            editButton.setAttribute("aria-label", "Edit Customer");

            editButton.addEventListener("click", function (event) {
                event.stopPropagation();
                editCustomerCart(customer);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-btn";
            deleteButton.textContent = "🗑️";
            deleteButton.title = "Delete Customer";
            deleteButton.setAttribute("aria-label", "Delete Customer");

            deleteButton.addEventListener("click", function (event) {
                event.stopPropagation();
                deleteCustomerCart(customer);
            });

            actions.append(editButton, deleteButton);

            card.append(heading, phone, address, gst, actions);

            // Clicking the card opens that customer's cart
            card.addEventListener("click", function () {
                openCustomerCart(customer);
            });

            // Keep keyboard support for opening the card
            card.addEventListener("keydown", function (event) {
                if (
                    (event.key === "Enter" || event.key === " ") &&
                    event.target === card
                ) {
                    event.preventDefault();
                    openCustomerCart(customer);
                }
            });

            container.appendChild(card);
        });
    } catch (error) {
        console.error("LOAD CUSTOMERS ERROR:", error);

        container.replaceChildren();

        const message = document.createElement("p");
        message.textContent =
            "Could not load customers. Please try again.";

        const retry = document.createElement("button");
        retry.className = "add-button";
        retry.textContent = "Retry";
        retry.onclick = loadCustomerCarts;

        container.append(message, retry);
    }
}



/* =========================
   EDIT CUSTOMER
========================= */

function editCustomerCart(customer) {
    if (!customer || !customer.phone) {
        showMessage("Customer phone number is missing.");
        return;
    }

    // Prevent duplicate edit dialogs.
    const existing = document.getElementById("editCustomerCartOverlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.id = "editCustomerCartOverlay";

    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        z-index: 100000;
    `;

    const modal = document.createElement("div");
    modal.style.cssText = `
        background: white;
        width: 100%;
        max-width: 450px;
        max-height: 90vh;
        overflow-y: auto;
        padding: 24px;
        border-radius: 10px;
        box-shadow: 0 5px 25px rgba(0,0,0,0.25);
        color: #222;
    `;

    const title = document.createElement("h2");
    title.textContent = "Edit Customer";
    title.style.marginTop = "0";

    const form = document.createElement("form");

    function createField(labelText, value, required, type = "text") {
        const wrapper = document.createElement("div");
        wrapper.style.marginBottom = "14px";

        const label = document.createElement("label");
        label.textContent = labelText;
        label.style.cssText =
            "display:block;margin-bottom:6px;font-weight:600;";

        const input = document.createElement("input");
        input.type = type;
        input.value = value || "";
        input.required = required;
        input.style.cssText = `
            width: 100%;
            padding: 10px;
            border: 1px solid #ccc;
            border-radius: 6px;
            box-sizing: border-box;
        `;

        wrapper.append(label, input);
        form.appendChild(wrapper);

        return input;
    }

    const nameInput = createField(
        "Customer Name",
        customer.person_name,
        true
    );

    const phoneInput = createField(
        "Phone Number",
        customer.phone,
        true,
        "tel"
    );

    const addressInput = createField(
        "Address",
        customer.address,
        true
    );

    const gstInput = createField(
        "GST Number (Optional)",
        customer.gstin,
        false
    );

    const buttons = document.createElement("div");
    buttons.style.cssText =
        "display:flex;justify-content:flex-end;gap:10px;margin-top:20px;";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    cancelButton.style.cssText = `
        padding: 10px 16px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        background: #6b7280;
        color: white;
    `;

    cancelButton.onclick = function () {
        overlay.remove();
    };

    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.textContent = "Save Changes";
    saveButton.className = "add-button";
    saveButton.style.cssText =
        "padding:10px 16px;border:none;border-radius:6px;cursor:pointer;";

    buttons.append(cancelButton, saveButton);
    form.appendChild(buttons);

    form.onsubmit = async function (event) {
        event.preventDefault();

        const personName = nameInput.value.trim();
        const newPhoneNumber = phoneInput.value.trim();
        const address = addressInput.value.trim();
        const gstin = gstInput.value.trim();

        if (!personName || !newPhoneNumber || !address) {
            showMessage(
                "Customer name, phone number, and address are required."
            );
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {
            await cartApi("renameCustomerCart", {
                old_phone_number: String(customer.phone),
                new_phone_number: newPhoneNumber,
                person_name: personName,
                address: address,
                gstin: gstin || null
            });

            overlay.remove();

            // Keep the current selection associated with the edited customer.
            if (
                selectedCustomerPhone === String(customer.phone)
            ) {
                selectedCustomerPhone = newPhoneNumber;
                selectedCustomerName = personName;

                const heading =
                    document.getElementById("selectedCustomerHeading");

                if (heading) {
                    heading.textContent = personName + "'s Cart";
                }
            }

            await loadCustomerCarts();
            showMessage("Customer updated successfully.", true);

        } catch (error) {
            console.error("EDIT CUSTOMER ERROR:", error);

            showMessage(
                "Could not update customer. Check whether the phone number already exists."
            );

            saveButton.disabled = false;
            saveButton.textContent = "Save Changes";
        }
    };

    modal.append(title, form);
    overlay.appendChild(modal);

    overlay.addEventListener("click", function (event) {
        if (event.target === overlay) {
            overlay.remove();
        }
    });

    document.body.appendChild(overlay);
    nameInput.focus();
}


/* =========================
   DELETE CUSTOMER
========================= */

async function deleteCustomerCart(customer) {
    if (!customer || !customer.phone) {
        showMessage("Customer phone number is missing.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete customer \"" +
        (customer.person_name || "Unnamed Customer") +
        "\"?\n\nCustomers with items remaining in their cart cannot be deleted."
    );

    if (!confirmed) return;

    try {
        await cartApi("deleteCustomerCart", {
            phone_number: String(customer.phone)
        });

        // If this customer was selected, return to the customer list.
        if (selectedCustomerPhone === String(customer.phone)) {
            await showCustomerSelection();
        } else {
            await loadCustomerCarts();
        }

        showMessage("Customer deleted successfully.", true);

    } catch (error) {
        console.error("DELETE CUSTOMER ERROR:", error);

        let message =
            "Could not delete customer. Please try again.";

        if (
            error.message.includes("409") ||
            error.message.toLowerCase().includes("cart is not empty")
        ) {
            message =
                "This customer's cart is not empty. Remove all cart items before deleting the customer.";
        }

        showMessage(message);
    }
}


async function addCustomerCart() {
    const name = document.getElementById("customerCartName");
    const phone = document.getElementById("customerCartPhone");
    const address = document.getElementById("customerCartAddress");
    const gst = document.getElementById("customerCartGST");

    const personName = name ? name.value.trim() : "";
    const phoneNumber = phone ? phone.value.trim() : "";
    const customerAddress = address ? address.value.trim() : "";
    const gstin = gst ? gst.value.trim() : "";

    if (!personName || !phoneNumber || !customerAddress) {
        showMessage(
            "Please enter the customer's name, phone number, and address."
        );
        return;
    }

    try {
        await cartApi("createCustomerCart", {
            person_name: personName,
            phone_number: phoneNumber,
            address: customerAddress,
            gstin: gstin || null
        });

        closeAddCustomerCart();

        showMessage("Customer added successfully.", true);

        await loadCustomerCarts();
    } catch (error) {
        console.error("ADD CUSTOMER ERROR:", error);

        showMessage(
            "Could not add customer. Check whether this phone number already exists."
        );
    }
}


async function openCustomerCart(customer) {
    if (!customer || !customer.phone) {
        showMessage("Customer phone number is missing.");
        return;
    }

    cartViewMode = "cart";

    // Customer table uses "phone".
    // Cart table API requests continue using "phone_number".
    selectedCustomerPhone = String(customer.phone);
    selectedCustomerName = String(customer.person_name || "");

    const customerView =
        document.getElementById("customerSelectionView");

    const cartView =
        document.getElementById("customerCartView");

    const heading =
        document.getElementById("selectedCustomerHeading");

    if (customerView) customerView.style.display = "none";
    if (cartView) cartView.style.display = "block";

    if (heading) {
        heading.textContent = selectedCustomerName + "'s Cart";
    }

    if (saleButton) {
        saleButton.style.display = "none";
    }

    cartItems = [];
    nextCartId = 1;

    const body = document.getElementById("cartBody");

    if (body) {
        body.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center;padding:20px;">
                    Loading cart...
                </td>
            </tr>
        `;
    }

    try {
        await loadSavedCart();
        await loadCart();
    } catch (error) {
        console.error("OPEN CUSTOMER CART ERROR:", error);
        showMessage("Could not load this customer's cart.");
    }
}


async function showCustomerSelection() {
    cartViewMode = "customers";

    selectedCustomerPhone = "";
    selectedCustomerName = "";

    cartItems = [];
    nextCartId = 1;

    const customerView =
        document.getElementById("customerSelectionView");

    const cartView =
        document.getElementById("customerCartView");

    if (customerView) customerView.style.display = "block";
    if (cartView) cartView.style.display = "none";

    if (saleButton) {
        saleButton.style.display = "none";
    }

    await loadCustomerCarts();
}
